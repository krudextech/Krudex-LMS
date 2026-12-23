-- pgTAP: 08_code_exercises (docs/TRD.md section 5). Fixtures are created inside the transaction and rolled back; no seed data is used.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(74);

-- Helpers. Impersonation: as_user/as_anon switch the DB role; as_pg returns to postgres.
grant all on table __tcache__ to authenticated, anon;
grant all on sequence __tresults___numb_seq, __tcache___id_seq to authenticated, anon;

create function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
end $$;
create function pg_temp.as_pg() returns void language plpgsql as $$
begin
  execute 'set local role postgres';
  perform set_config('request.jwt.claims', '', true);
end $$;
-- Run a query as the current role: row count / rows touched by a write.
create function pg_temp.cnt(q text) returns int language plpgsql as $$
declare n int;
begin execute 'select count(*) from (' || q || ') t' into n; return n; end $$;
create function pg_temp.affected(q text) returns int language plpgsql as $$
declare n int;
begin execute q; get diagnostics n = row_count; return n; end $$;

create function pg_temp.rls_denied(q text, descr text) returns text language plpgsql as $$
declare st text; msg text;
begin
  begin
    execute q;
  exception when others then
    get stacked diagnostics st = returned_sqlstate, msg = message_text;
    if st = '42501' and msg like 'new row violates row-level security policy%' then return ok(true, descr); end if;
    return ok(false, descr) || E'
' || diag('got ' || st || ': ' || msg);
  end;
  return ok(false, descr) || E'
' || diag('no error raised');
end $$;

-- Fixtures (all rolled back). Legend:
--   users   ADMIN | INS1 owns cx-pub and cx-draft | INS2 owns cx-oth | INS3 suspended instructor, owns cx-susp
--           L1, L2 enrolled in cx-pub | NE not enrolled | SUS suspended, enrolled in cx-pub
--   lessons cx-pub: prev (code, preview), gated (code), gated2 (code), noex (code, no exercise yet)
--           draftl (code, preview, in draft course) | suspl (suspended owner) | othl (cx-oth)
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at) values
  ('aaaaaaaa-0c00-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@code.test', '{"full_name":"CX Admin"}', now(), now(), now()),
  ('bbbbbbbb-0c00-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ins1@code.test', '{"full_name":"CX Owner"}', now(), now(), now()),
  ('bbbbbbbb-0c00-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ins2@code.test', '{"full_name":"CX Other Instructor"}', now(), now(), now()),
  ('bbbbbbbb-0c00-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ins3@code.test', '{"full_name":"CX Suspended Instructor"}', now(), now(), now()),
  ('cccccccc-0c00-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'l1@code.test', '{"full_name":"CX Learner One"}', now(), now(), now()),
  ('cccccccc-0c00-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'l2@code.test', '{"full_name":"CX Learner Two"}', now(), now(), now()),
  ('cccccccc-0c00-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ne@code.test', '{"full_name":"CX Not Enrolled"}', now(), now(), now()),
  ('cccccccc-0c00-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sus@code.test', '{"full_name":"CX Suspended"}', now(), now(), now());
update public.profiles set role = 'admin' where id = 'aaaaaaaa-0c00-0000-0000-000000000001';
update public.profiles set role = 'instructor' where id in ('bbbbbbbb-0c00-0000-0000-000000000001', 'bbbbbbbb-0c00-0000-0000-000000000002', 'bbbbbbbb-0c00-0000-0000-000000000003');
update public.profile_private set suspended = true where user_id in ('bbbbbbbb-0c00-0000-0000-000000000003', 'cccccccc-0c00-0000-0000-000000000004');

insert into public.courses (id, instructor_id, slug, title, status, published_at) values
  ('e0000000-0c00-0000-0000-000000000001', 'bbbbbbbb-0c00-0000-0000-000000000001', 'cx-pub', 'CX Published', 'published', now()),
  ('e0000000-0c00-0000-0000-000000000002', 'bbbbbbbb-0c00-0000-0000-000000000001', 'cx-draft', 'CX Draft', 'draft', null),
  ('e0000000-0c00-0000-0000-000000000003', 'bbbbbbbb-0c00-0000-0000-000000000003', 'cx-susp', 'CX Suspended Owner', 'draft', null),
  ('e0000000-0c00-0000-0000-000000000004', 'bbbbbbbb-0c00-0000-0000-000000000002', 'cx-oth', 'CX Other', 'published', now());
insert into public.modules (id, course_id, title, position) values
  ('f0000000-0c00-0000-0000-000000000001', 'e0000000-0c00-0000-0000-000000000001', 'm', 0),
  ('f0000000-0c00-0000-0000-000000000002', 'e0000000-0c00-0000-0000-000000000002', 'm', 0),
  ('f0000000-0c00-0000-0000-000000000003', 'e0000000-0c00-0000-0000-000000000003', 'm', 0),
  ('f0000000-0c00-0000-0000-000000000004', 'e0000000-0c00-0000-0000-000000000004', 'm', 0);
insert into public.lessons (id, module_id, title, kind, position, is_preview) values
  ('10000000-0c00-0000-0000-000000000001', 'f0000000-0c00-0000-0000-000000000001', 'prev', 'code', 0, true),
  ('10000000-0c00-0000-0000-000000000002', 'f0000000-0c00-0000-0000-000000000001', 'gated', 'code', 1, false),
  ('10000000-0c00-0000-0000-000000000003', 'f0000000-0c00-0000-0000-000000000001', 'gated2', 'code', 2, false),
  ('10000000-0c00-0000-0000-000000000004', 'f0000000-0c00-0000-0000-000000000001', 'noex', 'code', 3, false),
  ('10000000-0c00-0000-0000-000000000005', 'f0000000-0c00-0000-0000-000000000002', 'draftl', 'code', 0, true),
  ('10000000-0c00-0000-0000-000000000006', 'f0000000-0c00-0000-0000-000000000003', 'suspl', 'code', 0, false),
  ('10000000-0c00-0000-0000-000000000007', 'f0000000-0c00-0000-0000-000000000004', 'othl', 'code', 0, false);
insert into public.code_exercises (lesson_id, entry, starter, solution, tests)
select id, 'solve', '{"javascript":"", "python":""}'::jsonb, '{"javascript":"", "python":""}'::jsonb, '[{"args":[1],"expected":1}]'::jsonb
from (values ('10000000-0c00-0000-0000-000000000001'::uuid), ('10000000-0c00-0000-0000-000000000002'), ('10000000-0c00-0000-0000-000000000003'), ('10000000-0c00-0000-0000-000000000005'), ('10000000-0c00-0000-0000-000000000006')) v(id);
insert into public.enrollments (user_id, course_id) values
  ('cccccccc-0c00-0000-0000-000000000001', 'e0000000-0c00-0000-0000-000000000001'), ('cccccccc-0c00-0000-0000-000000000002', 'e0000000-0c00-0000-0000-000000000001'), ('cccccccc-0c00-0000-0000-000000000004', 'e0000000-0c00-0000-0000-000000000001');

-- ================================================================ code_exercises: read
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id in ('10000000-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000002', '10000000-0c00-0000-0000-000000000003')$$), 3, 'exercises: an enrolled learner reads every exercise of the course');
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000005'$$), 0, 'exercises: a learner cannot read a draft course preview');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000003');
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id in ('10000000-0c00-0000-0000-000000000002', '10000000-0c00-0000-0000-000000000003')$$), 0, 'exercises: a learner who is not enrolled reads no gated exercise');
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000001'$$), 1, 'exercises: a learner who is not enrolled reads a preview exercise');
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id in ('10000000-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000002', '10000000-0c00-0000-0000-000000000003', '10000000-0c00-0000-0000-000000000005', '10000000-0c00-0000-0000-000000000006', '10000000-0c00-0000-0000-000000000007')$$), 1, 'exercises: anon reads exactly one of these exercises');
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000001'$$), 1, 'exercises: and it is the published preview');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000004');
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000002'$$), 1, 'exercises: a suspended enrolled learner can still read');
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000005'$$), 1, 'exercises: the owner reads their draft exercise');
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id in ('10000000-0c00-0000-0000-000000000002', '10000000-0c00-0000-0000-000000000005')$$), 0, 'exercises: another instructor cannot read gated or draft exercises');
select pg_temp.as_user('aaaaaaaa-0c00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.code_exercises where lesson_id in ('10000000-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000002', '10000000-0c00-0000-0000-000000000003', '10000000-0c00-0000-0000-000000000005', '10000000-0c00-0000-0000-000000000006')$$), 5, 'exercises: an admin reads all');

-- ================================================================ code_exercises: write
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000001');
select lives_ok($$insert into public.code_exercises (lesson_id, entry, starter, solution, tests) values ('10000000-0c00-0000-0000-000000000004', 'f', '{"javascript":"","python":""}', '{"javascript":"","python":""}', '[1]')$$, 'exercises: the owner can add one');
select is(pg_temp.affected($$update public.code_exercises set entry = 'g' where lesson_id = '10000000-0c00-0000-0000-000000000004'$$), 1, 'exercises: the owner can edit it');
select is(pg_temp.affected($$delete from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000004'$$), 1, 'exercises: the owner can delete it');
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.code_exercises (lesson_id, entry, starter, solution, tests) values ('10000000-0c00-0000-0000-000000000004', 'f', '{"javascript":"","python":""}', '{"javascript":"","python":""}', '[1]')$$, 'exercises: another instructor cannot add one');
select is(pg_temp.affected($$update public.code_exercises set entry = 'hack' where lesson_id = '10000000-0c00-0000-0000-000000000001'$$), 0, 'exercises: another instructor cannot edit');
select is(pg_temp.affected($$delete from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000001'$$), 0, 'exercises: another instructor cannot delete');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.code_exercises (lesson_id, entry, starter, solution, tests) values ('10000000-0c00-0000-0000-000000000004', 'f', '{"javascript":"","python":""}', '{"javascript":"","python":""}', '[1]')$$, 'exercises: a learner cannot add one');
select is(pg_temp.affected($$update public.code_exercises set tests = '[0]' where lesson_id = '10000000-0c00-0000-0000-000000000002'$$), 0, 'exercises: a learner cannot edit the tests');
select is(pg_temp.affected($$delete from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000002'$$), 0, 'exercises: a learner cannot delete');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.code_exercises (lesson_id, entry, starter, solution, tests) values ('10000000-0c00-0000-0000-000000000004', 'f', '{"javascript":"","python":""}', '{"javascript":"","python":""}', '[1]')$$, 'exercises: anon cannot add one');
select is(pg_temp.affected($$update public.code_exercises set entry = 'hack' where lesson_id = '10000000-0c00-0000-0000-000000000001'$$), 0, 'exercises: anon cannot edit');
select is(pg_temp.affected($$delete from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000001'$$), 0, 'exercises: anon cannot delete');
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000003');
select is(pg_temp.affected($$update public.code_exercises set entry = 'hack' where lesson_id = '10000000-0c00-0000-0000-000000000006'$$), 0, 'exercises: a suspended owner cannot edit');
select is(pg_temp.affected($$delete from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000006'$$), 0, 'exercises: a suspended owner cannot delete');
select pg_temp.as_user('aaaaaaaa-0c00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.code_exercises set hints = '{h}' where lesson_id = '10000000-0c00-0000-0000-000000000006'$$), 1, 'exercises: an admin can edit any exercise');
select lives_ok($$insert into public.code_exercises (lesson_id, entry, starter, solution, tests) values ('10000000-0c00-0000-0000-000000000007', 'f', '{"javascript":"","python":""}', '{"javascript":"","python":""}', '[1]')$$, 'exercises: an admin can add to any course');
select is(pg_temp.affected($$delete from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000007'$$), 1, 'exercises: an admin can delete');
select pg_temp.as_pg();
select is((select entry from public.code_exercises where lesson_id = '10000000-0c00-0000-0000-000000000001'), 'solve', 'exercises: the denied writes left the row unchanged');

-- ================================================================ code_exercises: constraints
select throws_ok($$update public.code_exercises set entry = 'not valid' where lesson_id = '10000000-0c00-0000-0000-000000000001'$$, '23514', null, 'exercises: entry must be an identifier');
select throws_ok($$update public.code_exercises set starter = '{"python":""}' where lesson_id = '10000000-0c00-0000-0000-000000000001'$$, '23514', null, 'exercises: starter needs both languages');
select throws_ok($$update public.code_exercises set tests = '[]' where lesson_id = '10000000-0c00-0000-0000-000000000001'$$, '23514', null, 'exercises: at least one test');

-- ================================================================ code_drafts: insert
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000001');
select lives_ok($$insert into public.code_drafts (user_id, lesson_id, course_id, language, code) values ('cccccccc-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000002', 'e0000000-0c00-0000-0000-000000000004', 'python', 'v1')$$, 'drafts: an enrolled learner saves code');
select pg_temp.rls_denied($$insert into public.code_drafts (user_id, lesson_id, language, code) values ('cccccccc-0c00-0000-0000-000000000002', '10000000-0c00-0000-0000-000000000002', 'python', 'x')$$, 'drafts: cannot save code for someone else');
select throws_ok($$insert into public.code_drafts (user_id, lesson_id, language, code) values ('cccccccc-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000004', 'python', 'x')$$, '23514', 'This lesson has no coding exercise', 'drafts: a lesson without an exercise is rejected');
select throws_ok($$insert into public.code_drafts (user_id, lesson_id, language, code) values ('cccccccc-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000002', 'ruby', 'x')$$, '23514', null, 'drafts: unknown language is rejected');
-- The guard trigger looks the exercise up as the caller, before the insert policy is checked: someone who cannot read a
-- gated exercise is refused with 23514. The preview lesson, readable by everyone, exercises the policy itself.
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000003');
select throws_ok($$insert into public.code_drafts (user_id, lesson_id, language, code) values ('cccccccc-0c00-0000-0000-000000000003', '10000000-0c00-0000-0000-000000000002', 'python', 'x')$$, '23514', 'This lesson has no coding exercise', 'drafts: a gated exercise is refused without enrollment');
select pg_temp.rls_denied($$insert into public.code_drafts (user_id, lesson_id, language, code, solved_at) values ('cccccccc-0c00-0000-0000-000000000003', '10000000-0c00-0000-0000-000000000001', 'python', 'x', now())$$, 'drafts: needs enrollment, a preview is not enough');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000004');
select pg_temp.rls_denied($$insert into public.code_drafts (user_id, lesson_id, language, code) values ('cccccccc-0c00-0000-0000-000000000004', '10000000-0c00-0000-0000-000000000002', 'python', 'x')$$, 'drafts: a suspended learner cannot save');
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000002');
select throws_ok($$insert into public.code_drafts (user_id, lesson_id, language, code) values ('bbbbbbbb-0c00-0000-0000-000000000002', '10000000-0c00-0000-0000-000000000002', 'python', 'x')$$, '23514', 'This lesson has no coding exercise', 'drafts: another instructor is refused on a gated exercise');
select pg_temp.rls_denied($$insert into public.code_drafts (user_id, lesson_id, language, code) values ('bbbbbbbb-0c00-0000-0000-000000000002', '10000000-0c00-0000-0000-000000000001', 'python', 'x')$$, 'drafts: another instructor cannot save in this course');
select pg_temp.as_anon();
select throws_ok($$insert into public.code_drafts (user_id, lesson_id, language, code) values ('cccccccc-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000002', 'javascript', 'x')$$, '23514', 'This lesson has no coding exercise', 'drafts: anon is refused on a gated exercise');
select pg_temp.rls_denied($$insert into public.code_drafts (user_id, lesson_id, language, code) values ('cccccccc-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000001', 'javascript', 'x')$$, 'drafts: anon cannot save');
select pg_temp.as_pg();
select is((select course_id from public.code_drafts where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000002'), 'e0000000-0c00-0000-0000-000000000001'::uuid, 'drafts: course_id comes from the lesson, not the client');
select is((select count(*)::int from public.lesson_progress where user_id = 'cccccccc-0c00-0000-0000-000000000003'), 0, 'drafts: a denied solved insert leaves no progress');
insert into public.code_drafts (user_id, lesson_id, language, code) values ('cccccccc-0c00-0000-0000-000000000004', '10000000-0c00-0000-0000-000000000002', 'python', 'before suspension');

-- ================================================================ code_drafts: read
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.code_drafts where course_id = 'e0000000-0c00-0000-0000-000000000001'$$), 1, 'drafts: a learner reads only their own');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.code_drafts where course_id = 'e0000000-0c00-0000-0000-000000000001'$$), 0, 'drafts: a classmate reads nothing of others');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000003');
select is(pg_temp.cnt($$select 1 from public.code_drafts where course_id = 'e0000000-0c00-0000-0000-000000000001'$$), 0, 'drafts: a learner who is not enrolled reads nothing');
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.code_drafts$$), 0, 'drafts: anon reads nothing');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000004');
select is(pg_temp.cnt($$select 1 from public.code_drafts where course_id = 'e0000000-0c00-0000-0000-000000000001'$$), 1, 'drafts: a suspended learner can still read their own');
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.code_drafts where course_id = 'e0000000-0c00-0000-0000-000000000001'$$), 2, 'drafts: the course owner reads all of the course');
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.code_drafts where course_id = 'e0000000-0c00-0000-0000-000000000001'$$), 0, 'drafts: another instructor reads nothing');
select pg_temp.as_user('aaaaaaaa-0c00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.code_drafts where course_id = 'e0000000-0c00-0000-0000-000000000001'$$), 2, 'drafts: an admin reads all');

-- ================================================================ code_drafts: update
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.code_drafts set code = 'v2', user_id = 'cccccccc-0c00-0000-0000-000000000002', lesson_id = '10000000-0c00-0000-0000-000000000003', course_id = 'e0000000-0c00-0000-0000-000000000004', language = 'javascript' where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000002'$$), 1, 'drafts: a learner updates their own');
select pg_temp.as_pg();
select is((select code from public.code_drafts where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000002' and course_id = 'e0000000-0c00-0000-0000-000000000001' and language = 'python'), 'v2', 'drafts: only the code moved; identity columns are pinned');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000002');
select is(pg_temp.affected($$update public.code_drafts set code = 'hack' where user_id = 'cccccccc-0c00-0000-0000-000000000001'$$), 0, 'drafts: a classmate cannot update');
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.code_drafts set code = 'hack', solved_at = now() where user_id = 'cccccccc-0c00-0000-0000-000000000001'$$), 0, 'drafts: the course owner cannot update');
select pg_temp.as_user('bbbbbbbb-0c00-0000-0000-000000000002');
select is(pg_temp.affected($$update public.code_drafts set code = 'hack' where user_id = 'cccccccc-0c00-0000-0000-000000000001'$$), 0, 'drafts: another instructor cannot update');
select pg_temp.as_user('aaaaaaaa-0c00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.code_drafts set code = 'hack' where user_id = 'cccccccc-0c00-0000-0000-000000000001'$$), 0, 'drafts: an admin cannot update a learner''s code');
select pg_temp.as_anon();
select is(pg_temp.affected($$update public.code_drafts set code = 'hack'$$), 0, 'drafts: anon cannot update');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000004');
select is(pg_temp.affected($$update public.code_drafts set code = 'x', solved_at = now() where user_id = 'cccccccc-0c00-0000-0000-000000000004'$$), 0, 'drafts: a suspended learner cannot update');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.code_drafts where user_id = 'cccccccc-0c00-0000-0000-000000000001'$$), 0, 'drafts: there is no delete policy');

-- ================================================================ completion only by passing the tests
select throws_ok($$insert into public.lesson_progress (user_id, lesson_id, status) values ('cccccccc-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000002', 'completed')$$, '23514', 'Pass every test to complete this lesson', 'progress: a learner cannot insert a completed code lesson');
select lives_ok($$insert into public.lesson_progress (user_id, lesson_id, status) values ('cccccccc-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000002', 'in_progress')$$, 'progress: a learner can start a code lesson');
select throws_ok($$update public.lesson_progress set status = 'completed' where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000002'$$, '23514', 'Pass every test to complete this lesson', 'progress: nor mark it completed by update');
select is(pg_temp.affected($$update public.code_drafts set solved_at = '2026-01-02 00:00Z' where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000002'$$), 1, 'drafts: a learner reports a pass');
select pg_temp.as_pg();
select ok((select status = 'completed' and completed_at is not null from public.lesson_progress where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000002'), 'drafts: solving completes the started lesson');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000001');
select lives_ok($$update public.code_drafts set solved_at = null, code = 'experiment' where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000002'$$, 'drafts: the learner keeps experimenting');
select lives_ok($$update public.code_drafts set solved_at = '2026-03-04 00:00Z' where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000002'$$, 'drafts: a second pass is accepted');
select pg_temp.as_pg();
select is((select solved_at from public.code_drafts where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000002'), '2026-01-02 00:00Z'::timestamptz, 'drafts: solved_at is sticky');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000002');
select lives_ok($$insert into public.code_drafts (user_id, lesson_id, language, code, solved_at) values ('cccccccc-0c00-0000-0000-000000000002', '10000000-0c00-0000-0000-000000000003', 'javascript', 'ok', now())$$, 'drafts: a draft can be saved already solved');
select pg_temp.as_pg();
select is((select status::text from public.lesson_progress where user_id = 'cccccccc-0c00-0000-0000-000000000002' and lesson_id = '10000000-0c00-0000-0000-000000000003'), 'completed', 'drafts: inserting solved creates the completed progress');
select is((select count(*)::int from public.lesson_progress where user_id = 'cccccccc-0c00-0000-0000-000000000001' and lesson_id = '10000000-0c00-0000-0000-000000000003'), 0, 'drafts: nobody else''s progress is touched');

-- ================================================================ an exercise is no way around a quiz
select pg_temp.as_pg();
insert into public.lessons (id, module_id, title, kind, position) values ('10000000-0c00-0000-0000-000000000009', 'f0000000-0c00-0000-0000-000000000001', 'quiz', 'quiz', 9);
insert into public.code_exercises (lesson_id, entry, starter, solution, tests)
values ('10000000-0c00-0000-0000-000000000009', 'solve', '{"javascript":"", "python":""}', '{"javascript":"", "python":""}', '[{"args":[1],"expected":1}]');
select pg_temp.as_user('cccccccc-0c00-0000-0000-000000000001');
select throws_ok($$insert into public.code_drafts (user_id, lesson_id, language, code, solved_at) values ('cccccccc-0c00-0000-0000-000000000001', '10000000-0c00-0000-0000-000000000009', 'javascript', 'x', now())$$, '23514', 'This lesson has no coding exercise', 'drafts: an exercise attached to a quiz cannot be solved');
select pg_temp.as_pg();
select is((select count(*)::int from public.lesson_progress where lesson_id = '10000000-0c00-0000-0000-000000000009'), 0, 'drafts: and the quiz stays incomplete');

select * from finish();
rollback;
