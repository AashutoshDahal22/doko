-- Baseline for a fresh project only. Compare hosted objects and migration history
-- first. Stop on likely equivalents so an existing data model can be reconciled.
begin;

do $$
begin
  if exists (
    select 1 from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname not in ('pg_catalog', 'information_schema', 'auth', 'storage')
      and n.nspname !~ '^pg_'
      and c.relkind in ('r', 'p', 'v', 'm', 'f')
      and (
        lower(replace(c.relname, '_', '')) in (
          'group', 'groups', 'household', 'households', 'membership', 'memberships',
          'groupmember', 'groupmembers', 'groupmembership', 'groupmemberships',
          'householdmember', 'householdmembers', 'householdmembership', 'householdmemberships'
        )
        or exists (
          select 1 from pg_catalog.pg_attribute a
          where a.attrelid = c.oid and not a.attisdropped
          and a.attname in ('invite_code', 'group_id', 'household_id')
        )
      )
  ) or exists (
    select 1 from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('create_group', 'join_group', 'create_household', 'join_household')
  ) or pg_catalog.to_regnamespace('doko_private') is not null then
    raise exception 'Existing household objects detected. Review the hosted schema before applying this baseline.';
  end if;
end;
$$;

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60 and name = btrim(name)),
  invite_code text unique not null check (invite_code ~ '^[0-9A-F]{16}$'),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index group_members_user_idx on public.group_members (user_id, group_id);
create index groups_creator_idx on public.groups (created_by);

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
revoke all on public.groups, public.group_members from public, anon, authenticated;
grant select on public.groups, public.group_members to authenticated;

-- Run as the table owner to read membership without recursive RLS. This helper
-- accepts no user ID, only returns the caller's IDs and stays outside the API.
create schema doko_private;
revoke all on schema doko_private from public, anon, authenticated;
grant usage on schema doko_private to authenticated;

create function doko_private.my_group_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select group_id from public.group_members where user_id = (select auth.uid());
$$;
revoke all on function doko_private.my_group_ids() from public, anon, authenticated;
grant execute on function doko_private.my_group_ids() to authenticated;

create policy groups_read_memberships on public.groups for select to authenticated
  using (id in (select doko_private.my_group_ids()));
create policy members_read_memberships on public.group_members for select to authenticated
  using (group_id in (select doko_private.my_group_ids()));

-- Direct INSERT, UPDATE and DELETE remain denied. These two narrowly scoped
-- owner-executed RPCs derive identity from Supabase and assign roles internally.
create function public.create_group(p_name text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  clean_name text := regexp_replace(p_name, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  new_id uuid;
begin
  if actor is null then raise exception 'Sign in required'; end if;
  if clean_name is null or char_length(clean_name) not between 1 and 60 then
    raise exception 'Enter a household name between 1 and 60 characters';
  end if;

  -- Let the unique constraint handle concurrent collisions, then retry.
  for attempt in 1..5 loop
    insert into public.groups (name, invite_code, created_by)
    -- Each UUID's first eight hex digits supply 32 independent random bits.
    values (clean_name, upper(left(gen_random_uuid()::text, 8) || left(gen_random_uuid()::text, 8)), actor)
    on conflict (invite_code) do nothing returning id into new_id;
    exit when new_id is not null;
  end loop;
  if new_id is null then raise exception 'Could not generate an invite code. Try again.'; end if;

  insert into public.group_members (group_id, user_id, role) values (new_id, actor, 'owner');
  return new_id;
end;
$$;

create function public.join_group(p_invite_code text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  target_id uuid;
begin
  if actor is null then raise exception 'Sign in required'; end if;

  select id into target_id from public.groups
  where invite_code = upper(regexp_replace(p_invite_code, '[[:space:]-]', '', 'g'));
  if target_id is null then raise exception 'Invalid invite code'; end if;

  insert into public.group_members (group_id, user_id, role)
  values (target_id, actor, 'member') on conflict (group_id, user_id) do nothing;
  if not found then raise exception 'Already a member'; end if;
  return target_id;
end;
$$;

revoke all on function public.create_group(text), public.join_group(text) from public, anon, authenticated;
grant execute on function public.create_group(text), public.join_group(text) to authenticated;

commit;
