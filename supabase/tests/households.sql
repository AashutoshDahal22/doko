-- Run as a privileged test runner in an isolated Supabase-compatible database.
-- Every application operation below runs under the actual API roles.
begin;

insert into auth.users (id) values
  ('11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222222'),
  ('33333333-3333-4333-8333-333333333333');

set local role anon;
do $$
begin
  if has_schema_privilege(current_user, 'doko_private', 'usage')
     or has_function_privilege(current_user, 'public.create_group(text)', 'execute')
     or has_function_privilege(current_user, 'public.join_group(text)', 'execute')
     or has_any_column_privilege(current_user, 'public.groups', 'select,insert,update')
     or has_any_column_privilege(current_user, 'public.group_members', 'select,insert,update')
     or has_table_privilege(current_user, 'public.groups', 'delete')
     or has_table_privilege(current_user, 'public.group_members', 'delete') then
    raise exception 'Unexpected anonymous access';
  end if;
end;
$$;

set local role authenticated;
do $$
declare
  a constant uuid := '11111111-1111-4111-8111-111111111111';
  b constant uuid := '22222222-2222-4222-8222-222222222222';
  c constant uuid := '33333333-3333-4333-8333-333333333333';
  home uuid;
  code text;
  stmt text;
begin
  perform set_config('request.jwt.claim.sub', a::text, true);

  begin
    perform public.create_group(E'  \t ');
    raise exception 'Accepted blank name';
  exception when raise_exception then
    if sqlerrm <> 'Enter a household name between 1 and 60 characters' then raise; end if;
  end;

  home := public.create_group('  Home  ');
  select invite_code into strict code from public.groups
    where id = home and created_by = a and name = 'Home';
  if code !~ '^[0-9A-F]{16}$' or not exists (
    select 1 from public.group_members where group_id = home and user_id = a and role = 'owner'
  ) then raise exception 'Invalid invite code or missing owner'; end if;
  perform public.create_group('Other home');
  if (select count(distinct invite_code) from public.groups) <> 2 then
    raise exception 'Multiple memberships or unique codes failed';
  end if;

  perform set_config('request.jwt.claim.sub', b::text, true);
  if exists (select 1 from public.groups) or exists (select 1 from public.group_members) then
    raise exception 'B sees private data before joining';
  end if;
  begin
    perform public.join_group('invalid');
    raise exception 'Accepted invalid code';
  exception when raise_exception then
    if sqlerrm <> 'Invalid invite code' then raise; end if;
  end;
  if public.join_group(lower(
    ' ' || left(code, 4) || '-' || substr(code, 5, 4) || ' ' || substr(code, 9, 4) || '-' || right(code, 4) || ' '
  )) is distinct from home then
    raise exception 'Incorrect group joined';
  end if;
  begin
    perform public.join_group(code);
    raise exception 'Accepted duplicate';
  exception when raise_exception then
    if sqlerrm <> 'Already a member' then raise; end if;
  end;
  if (select count(*) from public.groups) <> 1
     or (select count(*) from public.group_members) <> 2
     or not exists (select 1 from public.group_members where user_id = b and role = 'member')
     or not exists (select 1 from public.group_members where user_id = a and role = 'owner') then
    raise exception 'B sees incorrect groups or roster';
  end if;
  begin
    update public.group_members set role = 'owner' where user_id = b;
    raise exception 'Member could self-promote';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub', c::text, true);
  if exists (select 1 from public.groups) or exists (select 1 from public.group_members) then
    raise exception 'C sees private data';
  end if;
  foreach stmt in array array[
    format('insert into public.groups (name, invite_code, created_by) values (''Spoof'', ''1122334455667788'', %L)', a),
    format('insert into public.group_members (group_id, user_id, role) values (%L, %L, ''owner'')', home, c),
    'update public.groups set invite_code = ''1122334455667788''',
    'update public.group_members set role = ''owner''',
    'delete from public.group_members',
    'delete from public.groups'
  ] loop
    begin
      execute stmt;
      raise exception 'Direct write unexpectedly allowed: %', stmt;
    exception when insufficient_privilege then null;
    end;
  end loop;

  perform set_config('request.jwt.claim.sub', a::text, true);
  if (select count(*) from public.group_members where group_id = home) <> 2 then
    raise exception 'A cannot see both members';
  end if;
end;
$$;

rollback;
