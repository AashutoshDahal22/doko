-- Keep privileged code outside the exposed Data API schemas. Moving the
-- original functions preserves their owner, fixed search path and ACLs.
alter function public.create_group(text) set schema doko_private;
alter function public.join_group(text) set schema doko_private;

-- Maintain the exact PostgREST contract. Callers may only supply a name
-- or invite code. The private implementations still derive auth.uid().
create function public.create_group(p_name text)
returns uuid language sql security invoker set search_path = ''
as $$ select doko_private.create_group(p_name); $$;

create function public.join_group(p_invite_code text)
returns uuid language sql security invoker set search_path = ''
as $$ select doko_private.join_group(p_invite_code); $$;

revoke all on function public.create_group(text), public.join_group(text) from public, anon, authenticated;
grant execute on function public.create_group(text), public.join_group(text) to authenticated;
