-- Run after all migrations in an isolated database as a privileged test runner.
begin;

insert into auth.users (id) values
  ('11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222222'),
  ('33333333-3333-4333-8333-333333333333');

set local role anon;
do $$
declare
  relation text;
begin
  foreach relation in array array['public.profiles', 'public.shopping_lists', 'public.shopping_list_items'] loop
    if has_any_column_privilege(current_user, relation, 'select,insert,update')
       or has_table_privilege(current_user, relation, 'delete') then
      raise exception 'Unexpected anonymous access to %', relation;
    end if;
  end loop;
end;
$$;

set local role authenticated;
do $$
declare
  a constant uuid := '11111111-1111-4111-8111-111111111111';
  b constant uuid := '22222222-2222-4222-8222-222222222222';
  c constant uuid := '33333333-3333-4333-8333-333333333333';
  home uuid;
  other_home uuid;
  groceries uuid;
  spare uuid;
  milk uuid;
  bread uuid;
  code text;
  stmt text;
  affected bigint;
begin
  perform set_config('request.jwt.claim.sub', a::text, true);
  if (select count(*) from public.profiles) <> 1 then raise exception 'A profile isolation failed'; end if;
  if has_table_privilege(current_user, 'public.profiles', 'delete')
     or has_any_column_privilege(current_user, 'public.profiles', 'insert')
     or has_column_privilege(current_user, 'public.profiles', 'id', 'update')
     or has_column_privilege(current_user, 'public.profiles', 'updated_at', 'update')
  then raise exception 'Profile write privileges too broad'; end if;
  update public.profiles set display_name = 'Alice' where id = a;
  if not exists (select 1 from public.profiles where id = a and display_name = 'Alice' and updated_at > created_at)
  then raise exception 'A cannot edit own profile or timestamp is stale'; end if;

  home := public.create_group('Home');
  update public.groups set name = 'Family' where id = home;
  select invite_code into strict code from public.groups where id = home and name = 'Family';
  insert into public.shopping_lists (group_id, title) values (home, 'Groceries') returning id into groceries;
  insert into public.shopping_list_items (list_id, name, quantity)
    values (groceries, 'Milk', '1 L') returning id into milk;

  perform set_config('request.jwt.claim.sub', b::text, true);
  perform public.join_group(code);
  if (select count(*) from public.profiles) <> 1 or not exists (select 1 from public.profiles where id = b)
     or not exists (select 1 from public.shopping_lists where id = groceries and created_by = a and title = 'Groceries')
     or not exists (select 1 from public.shopping_list_items where id = milk and created_by = a and not is_completed)
  then raise exception 'B cannot see shared data or profile isolation failed'; end if;

  -- Both target parents are accessible. Membership alone must not permit moving data.
  other_home := public.create_group('Second home');
  insert into public.shopping_lists (group_id, title) values (home, 'Spare') returning id into spare;
  foreach stmt in array array[
    format('update public.profiles set display_name = ''Bob'' where id = %L', a),
    format('update public.groups set name = ''Not owner'' where id = %L', home),
    format('update public.groups set created_by = %L where id = %L', a, other_home),
    format('update public.group_members set role = ''owner'' where group_id = %L and user_id = %L', home, b),
    format('delete from public.group_members where group_id = %L and user_id = %L', home, a),
    format('insert into public.group_members (group_id,user_id,role) values (%L,%L,''member'')', home, c),
    format('insert into public.shopping_lists (group_id,title,created_by) values (%L,''Fake'',%L)', home, a),
    format('insert into public.shopping_list_items (list_id,name,quantity,created_by) values (%L,''Fake'',''1'',%L)', groceries, a),
    format('update public.shopping_lists set created_by = %L where id = %L', b, groceries),
    format('update public.shopping_list_items set created_by = %L where id = %L', b, milk),
    format('update public.shopping_lists set group_id = %L where id = %L', other_home, groceries),
    format('update public.shopping_list_items set list_id = %L where id = %L', spare, milk)
  ] loop
    begin
      execute stmt;
      get diagnostics affected = row_count;
      if affected <> 0 then raise exception 'Unauthorized member write: %', stmt; end if;
    exception when insufficient_privilege then null;
    end;
  end loop;

  update public.shopping_lists set title = 'Weekly' where id = groceries;
  update public.shopping_list_items set name = 'Oat milk', quantity = '2 cartons', is_completed = true where id = milk;
  insert into public.shopping_list_items (list_id, name, quantity, is_completed)
    values (groceries, 'Bread', '1 loaf', false) returning id into bread;

  perform set_config('request.jwt.claim.sub', c::text, true);
  if (select count(*) from public.profiles) <> 1 or not exists (select 1 from public.profiles where id = c)
     or exists (select 1 from public.groups where id = home)
     or exists (select 1 from public.group_members where group_id = home)
     or exists (select 1 from public.shopping_lists)
     or exists (select 1 from public.shopping_list_items)
  then raise exception 'C sees private data or lacks own profile'; end if;
  foreach stmt in array array[
    format('update public.groups set name = ''Outsider'' where id = %L', home),
    format('insert into public.shopping_lists (group_id,title) values (%L,''Outsider'')', home),
    format('update public.shopping_lists set title = ''Outsider'' where id = %L', groceries),
    format('insert into public.shopping_list_items (list_id,name,quantity) values (%L,''Outsider'',''1'')', groceries),
    format('update public.shopping_list_items set is_completed = false where id = %L', milk),
    format('delete from public.shopping_list_items where id = %L', milk),
    format('delete from public.shopping_lists where id = %L', groceries)
  ] loop
    begin
      execute stmt;
      get diagnostics affected = row_count;
      if affected <> 0 then raise exception 'Unauthorized outsider write: %', stmt; end if;
    exception when insufficient_privilege then null;
    end;
  end loop;

  perform set_config('request.jwt.claim.sub', a::text, true);
  if not exists (select 1 from public.profiles where id = a and display_name = 'Alice')
     or not exists (select 1 from public.groups where id = home and name = 'Family' and updated_at > created_at)
     or not exists (select 1 from public.shopping_lists where id = groceries and title = 'Weekly'
                    and created_by = a and updated_at > created_at)
     or not exists (select 1 from public.shopping_lists where id = spare and created_by = b)
     or not exists (select 1 from public.shopping_list_items where id = milk and name = 'Oat milk'
                    and quantity = '2 cartons' and is_completed and created_by = a and updated_at > created_at)
     or not exists (select 1 from public.shopping_list_items where id = bread and created_by = b)
  then raise exception 'A cannot see the expected edits'; end if;

  perform set_config('request.jwt.claim.sub', b::text, true);
  update public.shopping_list_items set is_completed = false where id = milk;
  delete from public.shopping_list_items where id = milk and not is_completed;
  if not found then raise exception 'B cannot uncheck and delete A''s item'; end if;
  perform set_config('doko.test_bread', bread::text, true);
  delete from public.shopping_lists where id = groceries;
  if not found then raise exception 'B cannot delete A''s list'; end if;
end;
$$;

-- A deleted parent can hide orphaned rows via RLS. Verify the actual cascade.
reset role;
do $$
begin
  if exists (select 1 from public.shopping_list_items where id = current_setting('doko.test_bread')::uuid)
  then raise exception 'Item survived list deletion'; end if;
end;
$$;

rollback;
