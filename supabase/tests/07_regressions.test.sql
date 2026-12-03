-- Regressions found after the main suite was written.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values ('dddddddd-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'reg.instructor@pt.test', '{"full_name":"Reg Instructor"}', now(), now(), now());
update public.profiles set role = 'instructor' where id = 'dddddddd-0000-0000-0000-000000000001';

select set_config('request.jwt.claims', json_build_object('sub', 'dddddddd-0000-0000-0000-000000000001', 'role', 'authenticated')::text, true);
set local role authenticated;

-- createCourse uses INSERT ... RETURNING; the new row must be readable by its owner in the same statement.
select lives_ok(
  $$insert into public.courses (instructor_id, title, slug) values ('dddddddd-0000-0000-0000-000000000001', 'Regression course', 'regression-course-returning') returning id$$,
  'courses: an instructor can create a course with RETURNING (Studio "Create course")'
);
select is(
  (select status::text from public.courses where slug = 'regression-course-returning'),
  'draft',
  'courses: the created course is a draft the owner can read'
);

set local role postgres;
select set_config('request.jwt.claims', '', true);
set local role anon;
select is((select count(*)::int from public.courses where slug = 'regression-course-returning'), 0, 'courses: a visitor cannot see the new draft');
set local role postgres;

select * from finish();
rollback;
