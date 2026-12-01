-- Permanently deleting a staff member removes their login (email, password, authenticator) but keeps
-- their staff record and name, so the inquiries they handled, the posts they wrote and their audit
-- entries still say who did the work. These are business records.

-- Marks a staff record whose login was permanently deleted. Only the server sets it (no grant).
alter table public.admin_profiles add column deleted_at timestamptz;

-- A record whose login is gone can never be switched back on.
alter table public.admin_profiles add constraint admin_profiles_deleted_stays_off
  check (deleted_at is null or not is_active);

-- Deleting the login no longer deletes the staff record with it. New records are still only made
-- by accept_team_invite, which checks the login exists first.
alter table public.admin_profiles drop constraint admin_profiles_id_fkey;

-- Audit entries keep the id of whoever did the action, even after their login is deleted.
alter table public.audit_log drop constraint audit_log_actor_id_fkey;

-- Every staff name, past and present, for labelling past work (who handled an inquiry, who made a
-- change). Admins only; it returns names and whether the person is still on the team, nothing else.
create function public.list_staff_names()
returns table (id uuid, full_name text, is_active boolean)
language sql stable security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.is_active
  from public.admin_profiles p
  where (select public.is_admin())
  order by p.full_name;
$$;

revoke execute on function public.list_staff_names() from public, anon;
grant execute on function public.list_staff_names() to authenticated;
