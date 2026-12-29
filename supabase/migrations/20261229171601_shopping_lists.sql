create table public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null check (title ~ '[^[:space:]]'),
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.shopping_lists(id) on delete cascade,
  name text not null check (name ~ '[^[:space:]]'),
  quantity text check (quantity ~ '[^[:space:]]'),
  is_completed boolean not null default false,
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shopping_lists_group_idx on public.shopping_lists (group_id, created_at);
create index shopping_lists_creator_idx on public.shopping_lists (created_by);
create index shopping_items_list_idx on public.shopping_list_items (list_id, created_at);
create index shopping_items_creator_idx on public.shopping_list_items (created_by);

create trigger shopping_lists_touch_updated_at before update on public.shopping_lists
  for each row execute function doko_private.touch_updated_at();
create trigger shopping_items_touch_updated_at before update on public.shopping_list_items
  for each row execute function doko_private.touch_updated_at();

alter table public.shopping_lists enable row level security;
alter table public.shopping_list_items enable row level security;
revoke all on public.shopping_lists, public.shopping_list_items from public, anon, authenticated;

-- PostgreSQL derives IDs, authorship and timestamps. Even a member of both
-- households cannot reassign a list or item across parents.
grant select, delete, insert (group_id, title), update (title)
  on public.shopping_lists to authenticated;
grant select, delete, insert (list_id, name, quantity, is_completed), update (name, quantity, is_completed)
  on public.shopping_list_items to authenticated;

create policy lists_read_member on public.shopping_lists for select to authenticated
  using (group_id in (select doko_private.my_group_ids()));
create policy lists_create_member on public.shopping_lists for insert to authenticated
  with check (created_by = (select auth.uid()) and group_id in (select doko_private.my_group_ids()));
create policy lists_edit_member on public.shopping_lists for update to authenticated
  using (group_id in (select doko_private.my_group_ids()))
  with check (group_id in (select doko_private.my_group_ids()));
create policy lists_delete_member on public.shopping_lists for delete to authenticated
  using (group_id in (select doko_private.my_group_ids()));

-- These subqueries run as the caller. The parent list's SELECT policy
-- already limits the visible IDs to this user's households.
create policy items_read_member on public.shopping_list_items for select to authenticated
  using (list_id in (select id from public.shopping_lists));
create policy items_create_member on public.shopping_list_items for insert to authenticated
  with check (created_by = (select auth.uid()) and list_id in (select id from public.shopping_lists));
create policy items_edit_member on public.shopping_list_items for update to authenticated
  using (list_id in (select id from public.shopping_lists))
  with check (list_id in (select id from public.shopping_lists));
create policy items_delete_member on public.shopping_list_items for delete to authenticated
  using (list_id in (select id from public.shopping_lists));
