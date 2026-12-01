-- Forgot password: one-time reset links for admins. Only a hash of each link's code is stored,
-- a link works once, and it expires an hour after it is sent.

create table public.password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.admin_profiles (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null default now() + interval '1 hour',
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index password_resets_user_id_idx on public.password_resets (user_id);

-- Only the server's reset routes touch this table, through the service role. Nobody else may
-- read or write it, signed in or not, so there are no policies for anon or authenticated.
alter table public.password_resets enable row level security;

revoke all on table public.password_resets from anon, authenticated, service_role;
grant select, insert, update, delete on table public.password_resets to service_role;

-- Finds the active admin with this email, for the reset request. Emails live in auth.users,
-- which the API cannot read, so this runs as its owner and is open to the service role only.
create function public.find_admin_for_reset(p_email text) returns uuid
language sql stable security definer
set search_path = ''
as $$
  select p.id
  from public.admin_profiles p
  join auth.users u on u.id = p.id
  where p.is_active and lower(u.email) = lower(btrim(p_email))
  limit 1;
$$;

revoke execute on function public.find_admin_for_reset(text) from public, anon, authenticated;
grant execute on function public.find_admin_for_reset(text) to service_role;
