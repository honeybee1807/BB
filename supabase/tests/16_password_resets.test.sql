-- Password reset links: only the server (service role) can touch them; nobody signed in or out can.
-- Users: a1 owner, a2 team member, a3 switched-off team member.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'Team@Test.local'),
  ('00000000-0000-0000-0000-0000000000a3', 'gone@test.local');
insert into public.admin_profiles (id, full_name, role, is_active) values
  ('00000000-0000-0000-0000-0000000000a1', 'Test Owner', 'owner', true),
  ('00000000-0000-0000-0000-0000000000a2', 'Test Team', 'team_member', true),
  ('00000000-0000-0000-0000-0000000000a3', 'Gone Team', 'team_member', false);
insert into public.password_resets (user_id, token_hash) values
  ('00000000-0000-0000-0000-0000000000a2', repeat('a', 64));

-- Structure
select ok((select relrowsecurity from pg_class where oid = 'public.password_resets'::regclass),
  'password_resets has RLS enabled');
select ok(not has_table_privilege('anon', 'public.password_resets', 'select,insert,update,delete,truncate'),
  'anon has no access to password_resets');
select ok(not has_table_privilege('authenticated', 'public.password_resets', 'select,insert,update,delete,truncate'),
  'authenticated has no access to password_resets');
select ok(has_table_privilege('service_role', 'public.password_resets', 'select,insert,update,delete'),
  'service_role can manage password_resets');
select ok(not has_function_privilege('anon', 'public.find_admin_for_reset(text)', 'execute'),
  'anon cannot look up admins by email');
select ok(not has_function_privilege('authenticated', 'public.find_admin_for_reset(text)', 'execute'),
  'authenticated cannot look up admins by email');
select is((select expires_at - created_at from public.password_resets where token_hash = repeat('a', 64)),
  interval '1 hour', 'a reset link expires after one hour');
select throws_ok($$insert into public.password_resets (user_id, token_hash) values
  ('00000000-0000-0000-0000-0000000000a1', 'not-a-hash')$$, '23514', null, 'only a 64-character hash is stored');

-- Looking up the admin for a reset
select is(public.find_admin_for_reset(' team@test.LOCAL '), '00000000-0000-0000-0000-0000000000a2'::uuid,
  'service role: finds an active admin whatever the letter case');
select is(public.find_admin_for_reset('gone@test.local'), null,
  'service role: a switched-off admin gets no reset link');
select is(public.find_admin_for_reset('nobody@test.local'), null, 'service role: an unknown email finds nobody');

-- Team member and owner sessions
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated","aal":"aal1"}', true);
set local role authenticated;
select throws_ok('select * from public.password_resets', '42501', null, 'team member: cannot read reset links');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}', true);
select throws_ok('select * from public.password_resets', '42501', null, 'owner: cannot read reset links');
select throws_ok($$select public.find_admin_for_reset('team@test.local')$$, '42501', null,
  'owner: cannot look up admins by email');

reset role;

-- Anon
set local role anon;
select throws_ok('select * from public.password_resets', '42501', null, 'anon: cannot read reset links');
select throws_ok($$insert into public.password_resets (user_id, token_hash) values
  ('00000000-0000-0000-0000-0000000000a1', repeat('b', 64))$$, '42501', null, 'anon: cannot add a reset link');

select * from finish();
rollback;
