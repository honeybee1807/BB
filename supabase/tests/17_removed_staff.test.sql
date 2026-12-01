-- Removed and deleted staff: their login can go, but their name stays on their past work.
-- Users: a1 owner, a2 team member, a3 removed member whose login is then deleted.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'team@test.local'),
  ('00000000-0000-0000-0000-0000000000a3', 'leaving@test.local');
insert into public.admin_profiles (id, full_name, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'Test Owner', 'owner'),
  ('00000000-0000-0000-0000-0000000000a2', 'Test Team', 'team_member'),
  ('00000000-0000-0000-0000-0000000000a3', 'Leaving Member', 'team_member');
insert into public.blog_posts (id, slug, title, author_id) values
  ('60000000-0000-0000-0000-000000000001', 'removed-staff-post', 'A post', '00000000-0000-0000-0000-0000000000a3');
insert into public.audit_log (actor_id, action) values ('00000000-0000-0000-0000-0000000000a3', 'post.create');

-- Structure
select ok(not has_column_privilege('authenticated', 'public.admin_profiles', 'deleted_at', 'update'),
  'authenticated cannot mark a login deleted');
select ok(not has_function_privilege('anon', 'public.list_staff_names()', 'execute'), 'anon cannot list staff names');
select ok(not has_function_privilege('authenticated', 'public.protect_active_staff_login()', 'execute'),
  'nobody calls the login guard directly');

-- The login of someone still on the team cannot be deleted
select throws_ok($$delete from auth.users where id = '00000000-0000-0000-0000-0000000000a3'$$, '23514', null,
  'an active member''s login cannot be deleted');

-- Remove them, then delete their login: their record and name stay with their work
update public.admin_profiles set is_active = false where id = '00000000-0000-0000-0000-0000000000a3';
update public.admin_profiles set deleted_at = now() where id = '00000000-0000-0000-0000-0000000000a3';
select lives_ok($$delete from auth.users where id = '00000000-0000-0000-0000-0000000000a3'$$,
  'a removed member''s login can be deleted');
select is((select full_name from public.admin_profiles where id = '00000000-0000-0000-0000-0000000000a3'),
  'Leaving Member', 'their name stays on record');
select is((select author_id from public.blog_posts where id = '60000000-0000-0000-0000-000000000001'),
  '00000000-0000-0000-0000-0000000000a3'::uuid, 'their blog post keeps its author');
select is((select count(*)::int from public.audit_log where actor_id = '00000000-0000-0000-0000-0000000000a3'), 1,
  'their audit entries still say who did it');
select throws_ok($$update public.admin_profiles set is_active = true where id = '00000000-0000-0000-0000-0000000000a3'$$,
  '23514', null, 'a deleted login can never be switched back on');

-- Team member: sees past and present names, nothing more
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated","aal":"aal1"}', true);
set local role authenticated;
select is((select full_name from public.list_staff_names() where id = '00000000-0000-0000-0000-0000000000a3'),
  'Leaving Member', 'team: former staff names are listed for past work');
select is((select is_active from public.list_staff_names() where id = '00000000-0000-0000-0000-0000000000a3'), false,
  'team: former staff are marked as no longer on the team');
reset role;

-- Anon
set local role anon;
select throws_ok('select * from public.list_staff_names()', '42501', null, 'anon: list_staff_names() is denied');
reset role;

select * from finish();
rollback;
