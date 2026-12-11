-- VIBES BAND MANAGER: allow admins to assign instruments to any member.
-- Run once in Supabase Dashboard -> SQL Editor.

create or replace function public.admin_set_member_instrument(
  p_user uuid,
  p_instrument text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only';
  end if;

  update public.profiles
  set instrument = nullif(trim(p_instrument), '')
  where id = p_user;

  if not found then
    raise exception 'Member profile not found';
  end if;
end;
$$;

revoke all on function public.admin_set_member_instrument(uuid, text) from public, anon;
grant execute on function public.admin_set_member_instrument(uuid, text) to authenticated;
