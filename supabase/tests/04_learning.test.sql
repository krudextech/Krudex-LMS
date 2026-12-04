-- pgTAP: 04_learning (docs/TRD.md section 5). Fixtures are created inside the transaction and rolled back; no seed data is used.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(130);

-- Helpers. Impersonation: as_user/as_anon/as_nouid switch the DB role; as_pg returns to postgres.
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
create function pg_temp.as_nouid() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"authenticated"}', true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.as_pg() returns void language plpgsql as $$
begin
  execute 'set local role postgres';
  perform set_config('request.jwt.claims', '', true);
end $$;
-- Run a query as the current role: row count / comma-joined sorted first column / rows touched by a write.
create function pg_temp.cnt(q text) returns int language plpgsql as $$
declare n int;
begin execute 'select count(*) from (' || q || ') t' into n; return n; end $$;
create function pg_temp.vals(q text) returns text language plpgsql as $$
declare r text;
begin
  execute 'select coalesce(string_agg(v::text, '','' order by v::text collate "C"), '''') from (' || q || ') t(v)' into r;
  return r;
end $$;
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
--   users   ADMIN aaaaaaaa-..01 | INS1 bbbbbbbb-..01 (owns most courses) | INS2 bbbbbbbb-..02 | INS3 bbbbbbbb-..03 (suspended instructor)
--           L1 cccccccc-..01 (enrolled in pub, arch, comp) | L2 cccccccc-..02 (not enrolled) | L3 cccccccc-..03 (suspended, enrolled in pub)
--   courses e0..01 pt-pub (pub, INS1) | 02 pt-draft | 03 pt-rev (in_review) | 04 pt-arch (archived) | 05 pt-oth (pub, INS2)
--           06 pt-comp (pub, INS1) | 07 pt-draft2 (draft, INS2) | 08 pt-susp (draft, INS3)
--   lessons (title = short name) p1 video preview, p2 article, p3 quiz pass 100, p4 quiz max 2 attempts, p5 assignment,
--           p6 article (module 2), p7 quiz without questions, dr preview in draft, ar in archived, c1/c2 in pt-comp, ot in pt-oth
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@pt.test', '{"full_name":"PT Admin"}', now(), now(), now()),
  ('bbbbbbbb-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ins1@pt.test',  '{"full_name":"PT Instructor One"}', now(), now(), now()),
  ('bbbbbbbb-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ins2@pt.test',  '{"full_name":"PT Instructor Two"}', now(), now(), now()),
  ('bbbbbbbb-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ins3@pt.test',  '{"full_name":"PT Instructor Three"}', now(), now(), now()),
  ('cccccccc-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'l1@pt.test',    '{"full_name":"PT Learner One"}', now(), now(), now()),
  ('cccccccc-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'l2@pt.test',    '{"full_name":"PT Learner Two"}', now(), now(), now()),
  ('cccccccc-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'l3@pt.test',    '{"full_name":"PT Learner Three"}', now(), now(), now());
update public.profiles set role = 'admin' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
update public.profiles set role = 'instructor' where id in ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000003');
update public.profile_private set suspended = true where user_id in ('bbbbbbbb-0000-0000-0000-000000000003', 'cccccccc-0000-0000-0000-000000000003');

insert into public.categories (id, slug, name) values ('90000000-0000-0000-0000-000000000001', 'pt-cat', 'PT Category');

insert into public.courses (id, instructor_id, category_id, slug, title, status, published_at) values
  ('e0000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 'pt-pub',    'PT Published', 'published', now()),
  ('e0000000-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 'pt-draft',  'PT Draft',     'draft', null),
  ('e0000000-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 'pt-rev',    'PT In Review', 'in_review', null),
  ('e0000000-0000-0000-0000-000000000004', 'bbbbbbbb-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 'pt-arch',   'PT Archived',  'archived', now()),
  ('e0000000-0000-0000-0000-000000000005', 'bbbbbbbb-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000001', 'pt-oth',    'PT Other Published', 'published', now()),
  ('e0000000-0000-0000-0000-000000000006', 'bbbbbbbb-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 'pt-comp',   'PT Completion', 'published', now()),
  ('e0000000-0000-0000-0000-000000000007', 'bbbbbbbb-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000001', 'pt-draft2', 'PT Other Draft', 'draft', null),
  ('e0000000-0000-0000-0000-000000000008', 'bbbbbbbb-0000-0000-0000-000000000003', '90000000-0000-0000-0000-000000000001', 'pt-susp',   'PT Suspended Owner', 'draft', null);

insert into public.modules (id, course_id, title, position) values
  ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'mp1', 0),
  ('f0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', 'mp2', 1),
  ('f0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000002', 'md', 0),
  ('f0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000004', 'ma', 0),
  ('f0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000006', 'mc', 0),
  ('f0000000-0000-0000-0000-000000000006', 'e0000000-0000-0000-0000-000000000005', 'mo', 0),
  ('f0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000008', 'ms', 0);

insert into public.lessons (id, module_id, title, kind, position, is_preview, pass_score, max_attempts) values
  ('10000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'p1', 'video',      0, true,  null, 0),
  ('10000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000001', 'p2', 'article',    1, false, null, 0),
  ('10000000-0000-0000-0000-000000000003', 'f0000000-0000-0000-0000-000000000001', 'p3', 'quiz',       2, false, 100, 0),
  ('10000000-0000-0000-0000-000000000004', 'f0000000-0000-0000-0000-000000000001', 'p4', 'quiz',       3, false, 100, 2),
  ('10000000-0000-0000-0000-000000000005', 'f0000000-0000-0000-0000-000000000001', 'p5', 'assignment', 4, false, null, 0),
  ('10000000-0000-0000-0000-000000000006', 'f0000000-0000-0000-0000-000000000002', 'p6', 'article',    0, false, null, 0),
  ('10000000-0000-0000-0000-000000000007', 'f0000000-0000-0000-0000-000000000002', 'p7', 'quiz',       1, false, null, 0),
  ('10000000-0000-0000-0000-000000000008', 'f0000000-0000-0000-0000-000000000003', 'dr', 'article',    0, true,  null, 0),
  ('10000000-0000-0000-0000-000000000009', 'f0000000-0000-0000-0000-000000000004', 'ar', 'article',    0, false, null, 0),
  ('10000000-0000-0000-0000-00000000000a', 'f0000000-0000-0000-0000-000000000005', 'c1', 'article',    0, false, null, 0),
  ('10000000-0000-0000-0000-00000000000b', 'f0000000-0000-0000-0000-000000000005', 'c2', 'video',      1, false, null, 0),
  ('10000000-0000-0000-0000-00000000000c', 'f0000000-0000-0000-0000-000000000006', 'ot', 'article',    0, false, null, 0);

insert into public.lesson_content (lesson_id, body_md) values
  ('10000000-0000-0000-0000-000000000001', 'b-p1'),
  ('10000000-0000-0000-0000-000000000002', 'b-p2'),
  ('10000000-0000-0000-0000-000000000006', 'b-p6'),
  ('10000000-0000-0000-0000-000000000008', 'b-dr'),
  ('10000000-0000-0000-0000-000000000009', 'b-ar'),
  ('10000000-0000-0000-0000-00000000000a', 'b-c1'),
  ('10000000-0000-0000-0000-00000000000b', 'b-c2'),
  ('10000000-0000-0000-0000-00000000000c', 'b-ot');

insert into public.lesson_resources (id, lesson_id, name, file_path, size_bytes) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'r-p1', 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001/a.pdf', 10),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'r-p2', 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000002/b.pdf', 10);

insert into public.quiz_questions (id, lesson_id, position, prompt, kind, options) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 0, 'q31', 'single', '[{"id":"a","text":"A"},{"id":"b","text":"B"},{"id":"c","text":"C"}]'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003', 1, 'q32', 'multi',  '[{"id":"a","text":"A"},{"id":"b","text":"B"},{"id":"c","text":"C"},{"id":"d","text":"D"}]'),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000004', 0, 'q41', 'single', '[{"id":"a","text":"A"},{"id":"b","text":"B"}]');
insert into public.quiz_keys (question_id, correct_ids) values
  ('20000000-0000-0000-0000-000000000001', '{a}'),
  ('20000000-0000-0000-0000-000000000002', '{a,c}'),
  ('20000000-0000-0000-0000-000000000003', '{a}');

insert into public.enrollments (user_id, course_id) values
  ('cccccccc-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001'),
  ('cccccccc-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000004'),
  ('cccccccc-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000006'),
  ('cccccccc-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001');

-- ================================================================ enrollments: insert
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select lives_ok($$insert into public.enrollments (user_id, course_id, completed_at) values ('cccccccc-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000005', now())$$, 'enrollments: a learner can enroll in a published course');
select pg_temp.rls_denied($$insert into public.enrollments (user_id, course_id) values ('cccccccc-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002')$$, 'enrollments: cannot enroll in a draft course');
select pg_temp.rls_denied($$insert into public.enrollments (user_id, course_id) values ('cccccccc-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000003')$$, 'enrollments: cannot enroll in a course in review');
select pg_temp.rls_denied($$insert into public.enrollments (user_id, course_id) values ('cccccccc-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000004')$$, 'enrollments: cannot enroll in an archived course');
select pg_temp.rls_denied($$insert into public.enrollments (user_id, course_id) values ('cccccccc-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000005')$$, 'enrollments: cannot enroll someone else');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.enrollments (user_id, course_id) values ('cccccccc-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000005')$$, 'enrollments: a suspended user cannot enroll');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.enrollments (user_id, course_id) values ('cccccccc-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000006')$$, 'enrollments: anon cannot enroll');
select pg_temp.as_pg();
select is((select completed_at from public.enrollments where user_id = 'cccccccc-0000-0000-0000-000000000002' and course_id = 'e0000000-0000-0000-0000-000000000005'), null, 'enrollments: a learner cannot enroll with completion pre-set');

-- ================================================================ enrollments: read and update
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.enrollments$$), 0, 'enrollments: anon sees nothing');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.enrollments$$), 3, 'enrollments: a learner sees only their own');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.enrollments$$), 1, 'enrollments: another learner sees only their own');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.enrollments where course_id::text like 'e0000000-%'$$), 4, 'enrollments: an instructor sees the enrollments of their own courses');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select user_id from public.enrollments where course_id::text like 'e0000000-%'$$), 'cccccccc-0000-0000-0000-000000000002', 'enrollments: another instructor sees only the enrollments of their own course');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.enrollments where course_id::text like 'e0000000-%'$$), 5, 'enrollments: an admin sees all');

select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.enrollments set last_lesson_id = '10000000-0000-0000-0000-000000000002', completed_at = now(), course_id = 'e0000000-0000-0000-0000-000000000005' where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000001'$$), 1, 'enrollments: a learner can update their own enrollment');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.affected($$update public.enrollments set last_lesson_id = '10000000-0000-0000-0000-000000000002' where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'enrollments: a learner cannot update someone else''s enrollment');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.enrollments set last_lesson_id = '10000000-0000-0000-0000-000000000002' where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'enrollments: an instructor cannot update a learner''s enrollment');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select is(pg_temp.affected($$update public.enrollments set last_lesson_id = '10000000-0000-0000-0000-000000000002' where user_id = 'cccccccc-0000-0000-0000-000000000003'$$), 0, 'enrollments: a suspended user cannot update their own enrollment');
select pg_temp.as_pg();
select ok((select last_lesson_id = '10000000-0000-0000-0000-000000000002' and completed_at is null and course_id = 'e0000000-0000-0000-0000-000000000001' from public.enrollments where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000001'),
  'enrollments: only last_lesson_id moves; completion and course are guarded');
select is((select last_lesson_id from public.enrollments where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000006'), null, 'enrollments: the cross-user update left the row unchanged');

-- ================================================================ lesson_progress: insert rules
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select lives_ok($$insert into public.lesson_progress (user_id, lesson_id, course_id, status) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000005', 'in_progress')$$, 'progress: an enrolled learner can start a lesson');
select pg_temp.as_pg();
select is((select course_id from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000002'), 'e0000000-0000-0000-0000-000000000001'::uuid, 'progress: course_id is derived from the lesson, never trusted from the client');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.lesson_progress (user_id, lesson_id) values ('cccccccc-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002')$$, 'progress: cannot write progress for someone else');
select pg_temp.rls_denied($$insert into public.lesson_progress (user_id, lesson_id) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-00000000000c')$$, 'progress: cannot track a lesson of a course you are not enrolled in');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.lesson_progress (user_id, lesson_id) values ('cccccccc-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002')$$, 'progress: a learner who is not enrolled cannot track a gated lesson');
select pg_temp.rls_denied($$insert into public.lesson_progress (user_id, lesson_id) values ('cccccccc-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001')$$, 'progress: a learner who is not enrolled cannot track even a preview lesson (docs/TRD.md 5.2: insert requires enrollment)');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.lesson_progress (user_id, lesson_id) values ('cccccccc-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002')$$, 'progress: a suspended learner cannot track progress');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.lesson_progress (user_id, lesson_id) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001')$$, 'progress: anon cannot track progress');

-- ================================================================ lesson_progress: guard (completion rules)
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.lesson_progress set position_sec = 30 where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000002'$$), 1, 'progress: a learner can save their position');
select is(pg_temp.affected($$update public.lesson_progress set status = 'completed' where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000002'$$), 1, 'progress: a learner can complete an article lesson');
select pg_temp.as_pg();
select ok((select status = 'completed' and completed_at is not null from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000002'), 'progress: completing stamps completed_at');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.lesson_progress set status = 'in_progress', position_sec = 5 where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000002'$$), 1, 'progress: saving position on a completed lesson is accepted');
select pg_temp.as_pg();
select ok((select status = 'completed' and completed_at is not null and position_sec = 5 from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000002'), 'progress: a completed lesson stays completed');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select throws_ok($$insert into public.lesson_progress (user_id, lesson_id, status) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'completed')$$, '23514', 'Pass the quiz to complete this lesson', 'progress: a quiz cannot be marked complete directly');
select throws_ok($$insert into public.lesson_progress (user_id, lesson_id, status) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'completed')$$, '23514', 'Submit the assignment to complete this lesson', 'progress: an assignment cannot be marked complete directly');
select lives_ok($$insert into public.lesson_progress (user_id, lesson_id) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003')$$, 'progress: a quiz can be started');
select throws_ok($$update public.lesson_progress set status = 'completed' where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000003'$$, '23514', 'Pass the quiz to complete this lesson', 'progress: a started quiz cannot be completed by updating the row');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.affected($$update public.lesson_progress set status = 'completed' where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000002'$$), 0, 'progress: a learner cannot update someone else''s progress');
select pg_temp.as_pg();
insert into public.lesson_progress (user_id, lesson_id) values ('cccccccc-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$update public.lesson_progress set position_sec = 9 where user_id = 'cccccccc-0000-0000-0000-000000000003' and lesson_id = '10000000-0000-0000-0000-000000000002'$$, 'progress: a suspended learner cannot update progress');

-- ================================================================ lesson_progress: read
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.lesson_progress$$), 0, 'progress: anon sees nothing');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 2, 'progress: a learner sees their own rows');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'progress: another learner cannot see them');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 2, 'progress: the course owner sees learner progress');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.lesson_progress where user_id in ('cccccccc-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000003')$$), 0, 'progress: another instructor cannot see it');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 2, 'progress: an admin sees learner progress');

-- ================================================================ completion trigger and certificates
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select lives_ok($$insert into public.lesson_progress (user_id, lesson_id, status) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-00000000000a', 'completed')$$, 'completion: finish the first lesson of the course');
select pg_temp.as_pg();
select is((select count(*)::int from public.certificates where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000006'), 0, 'completion: no certificate while lessons remain');
select is((select completed_at from public.enrollments where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000006'), null, 'completion: the enrollment is not complete while lessons remain');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select lives_ok($$insert into public.lesson_progress (user_id, lesson_id, status) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-00000000000b', 'completed')$$, 'completion: finish the last lesson');
select pg_temp.as_pg();
select is((select count(*)::int from public.certificates where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000006'), 1, 'completion: finishing every lesson issues exactly one certificate');
select ok((select completed_at is not null from public.enrollments where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000006'), 'completion: the enrollment is stamped complete');
select ok((select code ~ '^[0-9A-F]{10}$' from public.certificates where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000006'), 'completion: the certificate gets a 10-character code');
select is((select count(*)::int from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000001' and kind = 'certificate_issued' and title = 'You completed PT Completion'), 1, 'completion: the learner is notified once');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.lesson_progress set status = 'completed' where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-00000000000b'$$), 1, 'completion: re-saving a completed lesson is accepted');
select pg_temp.as_pg();
select is((select count(*)::int from public.certificates where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000006'), 1, 'completion: re-saving does not issue a second certificate');
select is((select count(*)::int from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000001' and kind = 'certificate_issued'), 1, 'completion: re-saving does not notify again');
select is((select count(*)::int from public.certificates where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000001'), 0, 'completion: a partly finished course has no certificate');

select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.certificates$$), 1, 'certificates: a learner sees their own');
select pg_temp.rls_denied($$insert into public.certificates (user_id, course_id) values ('cccccccc-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001')$$, 'certificates: a learner cannot issue one');
select is(pg_temp.affected($$delete from public.certificates where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'certificates: a learner cannot delete one');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.certificates$$), 0, 'certificates: another learner sees none');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.certificates where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 1, 'certificates: the course owner can see them');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.certificates where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'certificates: another instructor cannot');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.certificates where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 1, 'certificates: an admin can see them');
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.certificates$$), 0, 'certificates: anon cannot list them');

-- ================================================================ notes
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select lives_ok($$insert into public.notes (id, user_id, lesson_id, body, position_sec) values ('a5000000-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'remember this', 42)$$, 'notes: an enrolled learner can add a note');
select pg_temp.rls_denied($$insert into public.notes (user_id, lesson_id, body) values ('cccccccc-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'forged')$$, 'notes: cannot add a note as someone else');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.notes (user_id, lesson_id, body) values ('cccccccc-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'no access')$$, 'notes: a learner who is not enrolled cannot add a note to a gated lesson');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.notes (user_id, lesson_id, body) values ('cccccccc-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'suspended')$$, 'notes: a suspended learner cannot add a note');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.notes (user_id, lesson_id, body) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'anon')$$, 'notes: anon cannot add a note');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.notes$$), 1, 'notes: a learner reads their own notes');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.notes$$), 0, 'notes: other learners cannot read them');
select is(pg_temp.affected($$update public.notes set body = 'Hacked' where id = 'a5000000-0000-0000-0000-000000000001'$$), 0, 'notes: other learners cannot edit them');
select is(pg_temp.affected($$delete from public.notes where id = 'a5000000-0000-0000-0000-000000000001'$$), 0, 'notes: other learners cannot delete them');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.notes$$), 0, 'notes: the course owner cannot read them');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.notes$$), 0, 'notes: even an admin cannot read them');
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.notes$$), 0, 'notes: anon cannot read them');
select pg_temp.as_pg();
insert into public.notes (id, user_id, lesson_id, body) values ('a5000000-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'suspended note');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select is(pg_temp.affected($$delete from public.notes where id = 'a5000000-0000-0000-0000-000000000002'$$), 0, 'notes: a suspended learner cannot delete their note');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.notes set body = 'edited' where id = 'a5000000-0000-0000-0000-000000000001'$$), 1, 'notes: a learner can edit their own note');
select is(pg_temp.affected($$delete from public.notes where id = 'a5000000-0000-0000-0000-000000000001'$$), 1, 'notes: a learner can delete their own note');

-- ================================================================ quiz_attempts (written only by submit_quiz_attempt)
select pg_temp.as_pg();
insert into public.quiz_attempts (id, user_id, lesson_id, answers, score, passed) values ('a6000000-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', '{}', 0, false);
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.quiz_attempts (user_id, lesson_id, answers, score, passed) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', '{}', 100, true)$$, 'attempts: a learner cannot insert an attempt directly');
select is(pg_temp.affected($$update public.quiz_attempts set score = 100, passed = true$$), 0, 'attempts: a learner cannot change a score');
select is(pg_temp.affected($$delete from public.quiz_attempts$$), 0, 'attempts: a learner cannot delete an attempt');
select is(pg_temp.cnt($$select 1 from public.quiz_attempts where id = 'a6000000-0000-0000-0000-000000000001'$$), 1, 'attempts: a learner reads their own attempts');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.quiz_attempts$$), 0, 'attempts: other learners cannot read them');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.quiz_attempts where id = 'a6000000-0000-0000-0000-000000000001'$$), 1, 'attempts: the course owner can read them');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.quiz_attempts$$), 0, 'attempts: another instructor cannot');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.quiz_attempts where id = 'a6000000-0000-0000-0000-000000000001'$$), 1, 'attempts: an admin can read them');
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.quiz_attempts$$), 0, 'attempts: anon cannot read them');
select pg_temp.as_pg();
select is((select score from public.quiz_attempts where id = 'a6000000-0000-0000-0000-000000000001'), 0, 'attempts: the denied update left the score unchanged');

-- ================================================================ submissions
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select lives_ok($$insert into public.submissions (id, user_id, lesson_id, body_text, status, grade, feedback, graded_by, graded_at)
  values ('a7000000-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'my work', 'graded', 100, 'self graded', 'bbbbbbbb-0000-0000-0000-000000000001', now())$$, 'submissions: an enrolled learner can submit an assignment');
select pg_temp.as_pg();
select ok((select status = 'submitted' and grade is null and feedback is null and graded_by is null and graded_at is null and course_id = 'e0000000-0000-0000-0000-000000000001'
           from public.submissions where id = 'a7000000-0000-0000-0000-000000000001'), 'submissions: a learner cannot submit with a grade, and course_id is derived');
select ok((select status = 'completed' from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000005'), 'submissions: submitting completes the assignment lesson');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select throws_ok($$insert into public.submissions (user_id, lesson_id, body_text) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'again')$$, '23505', null, 'submissions: one submission per learner per lesson');
select throws_ok($$insert into public.submissions (user_id, lesson_id, body_text) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'not an assignment')$$, '23514', 'This lesson does not take submissions', 'submissions: only assignment lessons take submissions');
select pg_temp.rls_denied($$insert into public.submissions (user_id, lesson_id, body_text) values ('cccccccc-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005', 'forged')$$, 'submissions: cannot submit as someone else');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.submissions (user_id, lesson_id, body_text) values ('cccccccc-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005', 'not enrolled')$$, 'submissions: a learner who is not enrolled cannot submit');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.submissions (user_id, lesson_id, body_text) values ('cccccccc-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005', 'suspended')$$, 'submissions: a suspended learner cannot submit');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.submissions (user_id, lesson_id, body_text) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'anon')$$, 'submissions: anon cannot submit');
select is(pg_temp.cnt($$select 1 from public.submissions$$), 0, 'submissions: anon sees nothing');

select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.submissions$$), 1, 'submissions: a learner reads their own');
select is(pg_temp.affected($$update public.submissions set body_text = 'revised work' where id = 'a7000000-0000-0000-0000-000000000001'$$), 1, 'submissions: a learner can edit their own submission while it is open');
select is(pg_temp.affected($$update public.submissions set grade = 100, feedback = 'great', status = 'graded' where id = 'a7000000-0000-0000-0000-000000000001'$$), 1, 'submissions: a learner update that tries to grade is accepted but neutralised');
select pg_temp.as_pg();
select ok((select body_text = 'revised work' and status = 'submitted' and grade is null and feedback is null from public.submissions where id = 'a7000000-0000-0000-0000-000000000001'), 'submissions: the edit was saved and the self-grade ignored');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.submissions$$), 0, 'submissions: other learners cannot read them');
select is(pg_temp.affected($$update public.submissions set body_text = 'Hacked' where id = 'a7000000-0000-0000-0000-000000000001'$$), 0, 'submissions: other learners cannot edit them');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.submissions$$), 0, 'submissions: another instructor cannot read them');
select is(pg_temp.affected($$update public.submissions set grade = 10 where id = 'a7000000-0000-0000-0000-000000000001'$$), 0, 'submissions: another instructor cannot grade them');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.submissions$$), 1, 'submissions: the course owner can read them');
select throws_ok($$update public.submissions set body_text = 'rewritten by teacher' where id = 'a7000000-0000-0000-0000-000000000001'$$, '42501', 'Only the learner can change their submission', 'submissions: the course owner cannot rewrite the learner''s work');
select is(pg_temp.affected($$update public.submissions set grade = 80, feedback = 'Good work' where id = 'a7000000-0000-0000-0000-000000000001'$$), 1, 'submissions: the course owner can grade');
select pg_temp.as_pg();
select ok((select status = 'graded' and grade = 80 and graded_by = 'bbbbbbbb-0000-0000-0000-000000000001' and graded_at is not null from public.submissions where id = 'a7000000-0000-0000-0000-000000000001'), 'submissions: grading sets status, graded_by and graded_at');
select is((select count(*)::int from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000001' and kind = 'submission_graded' and title = 'Your assignment was graded'
           and body = 'p5 — 80/100' and link = '/learn/pt-pub/10000000-0000-0000-0000-000000000005'), 1, 'submissions: grading notifies the learner');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select throws_ok($$update public.submissions set body_text = 'too late' where id = 'a7000000-0000-0000-0000-000000000001'$$, 'P0001', 'This submission has been graded and can no longer be edited', 'submissions: a graded submission is locked for the learner');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.submissions where id = 'a7000000-0000-0000-0000-000000000001'$$), 1, 'submissions: an admin can read them');
select is(pg_temp.affected($$update public.submissions set grade = 95, feedback = 'Excellent' where id = 'a7000000-0000-0000-0000-000000000001'$$), 1, 'submissions: an admin can grade');
select pg_temp.as_pg();
select ok((select grade = 95 and graded_by = 'aaaaaaaa-0000-0000-0000-000000000001' from public.submissions where id = 'a7000000-0000-0000-0000-000000000001'), 'submissions: a regrade records the new grader');
select is((select count(*)::int from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000001' and kind = 'submission_graded'), 2, 'submissions: each grade change notifies the learner');

-- ================================================================ notifications
select pg_temp.as_pg();
select public.notify('cccccccc-0000-0000-0000-000000000003', 'test', 'for the suspended learner', null, null);
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.notifications$$), 0, 'notifications: anon sees nothing');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.notifications where user_id <> 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'notifications: a learner never sees others'' notifications');
select is(pg_temp.cnt($$select 1 from public.notifications$$), 3, 'notifications: a learner sees their own');
select pg_temp.rls_denied($$insert into public.notifications (user_id, kind, title) values ('cccccccc-0000-0000-0000-000000000001', 'forged', 'forged')$$, 'notifications: a learner cannot create notifications');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.affected($$update public.notifications set read_at = now() where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'notifications: others cannot mark them read');
select is(pg_temp.affected($$delete from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'notifications: others cannot delete them');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'notifications: an instructor cannot read a learner''s notifications');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'notifications: an admin cannot read a learner''s notifications');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select cmp_ok(pg_temp.affected($$update public.notifications set read_at = now() where user_id = 'cccccccc-0000-0000-0000-000000000003'$$), '>', 0, 'notifications: a suspended user can still mark their own notifications read (documented exception)');
select cmp_ok(pg_temp.affected($$delete from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000003'$$), '>', 0, 'notifications: a suspended user can still delete their own notifications (documented exception)');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.notifications set read_at = now() where kind = 'certificate_issued'$$), 1, 'notifications: a learner can mark their own read');
select is(pg_temp.affected($$delete from public.notifications where kind = 'submission_graded'$$), 2, 'notifications: a learner can delete their own');

select * from finish();
rollback;
