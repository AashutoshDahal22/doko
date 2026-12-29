-- Preserve the existing household RPCs and all memberships. A conflicting
-- profiles table or trigger must be reconciled before this migration runs.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, update (display_name) on public.profiles to authenticated;

create policy profiles_read_self on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_edit_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Auth cannot insert through the client API. This trigger executes as the
-- migration owner and copies only the Auth-generated identity.
create function doko_private.create_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
revoke all on function doko_private.create_profile() from public, anon, authenticated;

create trigger doko_create_profile
  after insert on auth.users
  for each row execute function doko_private.create_profile();

-- Install the trigger before the backfill so concurrent signups can't fall
-- between the initial scan and registration of the trigger.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

alter table public.groups
  drop constraint groups_created_by_fkey,
  add constraint groups_created_by_fkey foreign key (created_by) references public.profiles(id),
  add column updated_at timestamptz not null default now(),
  add constraint groups_nonblank_name check (name ~ '[^[:space:]]');

alter table public.group_members
  drop constraint group_members_user_id_fkey,
  add constraint group_members_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;

-- No client can change ownership, membership, invites or parent IDs.
-- The existing roster SELECT policy uses my_group_ids(), never groups.
grant update (name) on public.groups to authenticated;
create policy groups_rename_owner on public.groups for update to authenticated
  using (exists (
    select 1 from public.group_members m
    where m.group_id = groups.id and m.user_id = (select auth.uid()) and m.role = 'owner'
  ));

create function doko_private.touch_updated_at()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
revoke all on function doko_private.touch_updated_at() from public, anon, authenticated;

create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function doko_private.touch_updated_at();
create trigger groups_touch_updated_at before update on public.groups
  for each row execute function doko_private.touch_updated_at();
