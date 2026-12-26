-- pgTAP: 05_rpc (docs/TRD.md section 5). Fixtures are created inside the transaction and rolled back; no seed data is used.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(113);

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

-- ================================================================ submit_quiz_attempt: access and validation
select pg_temp.as_anon();
select throws_ok($$select public.submit_quiz_attempt('10000000-0000-0000-0000-000000000003', '{}')$$, '42501', 'permission denied for function submit_quiz_attempt', 'submit_quiz_attempt: anon cannot call it');
select pg_temp.as_nouid();
select throws_ok($$select public.submit_quiz_attempt('10000000-0000-0000-0000-000000000003', '{}')$$, '28000', 'Log in to take this quiz', 'submit_quiz_attempt: a request without a user is told to log in');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select throws_ok($$select public.submit_quiz_attempt('10000000-0000-0000-0000-000000000003', null)$$, '23514', 'Answers are missing or malformed', 'submit_quiz_attempt: missing answers are rejected');
select throws_ok($$select public.submit_quiz_attempt('10000000-0000-0000-0000-000000000003', '[]')$$, '23514', 'Answers are missing or malformed', 'submit_quiz_attempt: answers must be an object');
select throws_ok($$select public.submit_quiz_attempt('10000000-0000-0000-0000-000000000002', '{}')$$, 'P0002', 'Quiz not found', 'submit_quiz_attempt: a lesson that is not a quiz is not found');
select throws_ok($$select public.submit_quiz_attempt('ffffffff-0000-0000-0000-000000000000', '{}')$$, 'P0002', 'Quiz not found', 'submit_quiz_attempt: an unknown lesson is not found');
select throws_ok($$select public.submit_quiz_attempt('10000000-0000-0000-0000-000000000007', '{}')$$, 'P0002', 'This quiz has no questions yet', 'submit_quiz_attempt: a quiz without questions cannot be attempted');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select throws_ok($$select public.submit_quiz_attempt('10000000-0000-0000-0000-000000000003', '{}')$$, '42501', 'Enroll in this course to take the quiz', 'submit_quiz_attempt: a learner who is not enrolled cannot take the quiz');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select throws_ok($$select public.submit_quiz_attempt('10000000-0000-0000-0000-000000000003', '{}')$$, '42501', 'Your account is suspended', 'submit_quiz_attempt: a suspended learner cannot take the quiz');
select pg_temp.as_pg();
select is((select count(*)::int from public.quiz_attempts where lesson_id in ('10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000007')), 0, 'submit_quiz_attempt: rejected calls record no attempt');

-- ================================================================ submit_quiz_attempt: grading
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select set_config('pt.r', public.submit_quiz_attempt('10000000-0000-0000-0000-000000000003', '{"20000000-0000-0000-0000-000000000001": "a", "20000000-0000-0000-0000-000000000002": ["a"]}')::text, true);
select is((current_setting('pt.r')::jsonb ->> 'score')::int, 0, 'quiz grading: a non-array answer and an incomplete multi-select score zero');
select is((current_setting('pt.r')::jsonb ->> 'passed')::boolean, false, 'quiz grading: zero does not pass a pass mark of 100');
select is(array(select k from jsonb_object_keys(current_setting('pt.r')::jsonb) k order by k collate "C"),
  array['attempt_id', 'attempts_left', 'correct', 'pass_score', 'passed', 'results', 'score', 'total'], 'quiz grading: the response carries only scoring fields');
select ok(current_setting('pt.r') !~ 'correct_ids', 'quiz grading: the answer key is never returned');
select ok(not exists (select 1 from jsonb_array_elements(current_setting('pt.r')::jsonb -> 'results') e where e ? 'correct_ids' or e ? 'correct_answers'), 'quiz grading: per-question results do not reveal the key');
select is(jsonb_array_length(current_setting('pt.r')::jsonb -> 'results'), 2, 'quiz grading: one result per question');
select pg_temp.as_pg();
select is((select count(*)::int from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000003' and status = 'completed'), 0, 'quiz grading: a failed attempt does not complete the lesson');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select set_config('pt.r', public.submit_quiz_attempt('10000000-0000-0000-0000-000000000003', '{"20000000-0000-0000-0000-000000000001": ["a"], "20000000-0000-0000-0000-000000000002": ["a", "b", "c"]}')::text, true);
select is((current_setting('pt.r')::jsonb ->> 'score')::int, 50, 'quiz grading: an extra wrong option in a multi-select is wrong');
select is(current_setting('pt.r')::jsonb -> 'attempts_left', 'null'::jsonb, 'quiz grading: unlimited attempts report no limit');
select set_config('pt.r', public.submit_quiz_attempt('10000000-0000-0000-0000-000000000003', '{"20000000-0000-0000-0000-000000000001": ["a"], "20000000-0000-0000-0000-000000000002": ["c", "a", "a"]}')::text, true);
select is((current_setting('pt.r')::jsonb ->> 'score')::int, 100, 'quiz grading: multi-select ignores order and duplicates');
select is((current_setting('pt.r')::jsonb ->> 'passed')::boolean, true, 'quiz grading: a full score passes');
select is((current_setting('pt.r')::jsonb ->> 'correct')::int || '/' || (current_setting('pt.r')::jsonb ->> 'total'), '2/2', 'quiz grading: reports correct and total');
select ok(not exists (select 1 from jsonb_array_elements(current_setting('pt.r')::jsonb -> 'results') e where not (e ->> 'correct')::boolean), 'quiz grading: every question is marked correct');
select pg_temp.as_pg();
select is((select count(*)::int from public.quiz_attempts where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000003' and course_id = 'e0000000-0000-0000-0000-000000000001'), 3, 'quiz grading: each call records one attempt with the course');
select ok((select status = 'completed' and completed_at is not null from public.lesson_progress where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000003'), 'quiz grading: passing completes the lesson');
select is((select passed from public.quiz_attempts where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000003' order by created_at desc, score desc limit 1), true, 'quiz grading: the passing attempt is stored as passed');

-- max attempts (p4 allows 2)
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select set_config('pt.r', public.submit_quiz_attempt('10000000-0000-0000-0000-000000000004', '{"20000000-0000-0000-0000-000000000003": ["b"]}')::text, true);
select is((current_setting('pt.r')::jsonb ->> 'attempts_left')::int, 1, 'quiz attempts: the first of two attempts leaves one');
select set_config('pt.r', public.submit_quiz_attempt('10000000-0000-0000-0000-000000000004', '{"20000000-0000-0000-0000-000000000003": ["b"]}')::text, true);
select is((current_setting('pt.r')::jsonb ->> 'attempts_left')::int, 0, 'quiz attempts: the second attempt leaves none');
select throws_ok($$select public.submit_quiz_attempt('10000000-0000-0000-0000-000000000004', '{"20000000-0000-0000-0000-000000000003": ["a"]}')$$, 'P0001', 'You have used all 2 attempts for this quiz', 'quiz attempts: a third attempt is refused');
select pg_temp.as_pg();
select is((select count(*)::int from public.quiz_attempts where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000004'), 2, 'quiz attempts: the refused call recorded nothing');

-- ================================================================ reorder_curriculum
select pg_temp.as_anon();
select throws_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000001', '[]')$$, '42501', 'permission denied for function reorder_curriculum', 'reorder_curriculum: anon cannot call it');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select throws_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000001', '[]')$$, '42501', 'You can only reorder your own courses', 'reorder_curriculum: a learner cannot reorder');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select throws_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000001', '[]')$$, '42501', 'You can only reorder your own courses', 'reorder_curriculum: another instructor cannot reorder');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select throws_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000008', '[{"id": "f0000000-0000-0000-0000-000000000007", "lesson_ids": []}]')$$, 'P0002', 'A module in the new order no longer exists. Reload and try again.', 'reorder_curriculum: a suspended owner changes nothing (RLS blocks the write)');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select throws_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000001', '{}')$$, '23514', 'Curriculum order is malformed', 'reorder_curriculum: the payload must be an array');
select throws_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000001', '[{"id": "ffffffff-0000-0000-0000-000000000000", "lesson_ids": []}]')$$, 'P0002', 'A module in the new order no longer exists. Reload and try again.', 'reorder_curriculum: an unknown module is refused');
select throws_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000001', '[{"id": "f0000000-0000-0000-0000-000000000006", "lesson_ids": []}]')$$, 'P0002', 'A module in the new order no longer exists. Reload and try again.', 'reorder_curriculum: a module of another course is refused');
select throws_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000001', '[{"id": "f0000000-0000-0000-0000-000000000001", "lesson_ids": ["10000000-0000-0000-0000-00000000000c"]}]')$$, 'P0002', 'A lesson in the new order no longer exists. Reload and try again.', 'reorder_curriculum: a lesson of another course is refused');
select lives_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000001', '[{"id": "f0000000-0000-0000-0000-000000000002", "lesson_ids": ["10000000-0000-0000-0000-000000000007", "10000000-0000-0000-0000-000000000006"]}, {"id": "f0000000-0000-0000-0000-000000000001", "lesson_ids": ["10000000-0000-0000-0000-000000000005", "10000000-0000-0000-0000-000000000004", "10000000-0000-0000-0000-000000000003", "10000000-0000-0000-0000-000000000002", "10000000-0000-0000-0000-000000000001"]}]')$$, 'reorder_curriculum: an owner can reorder modules and lessons');
select lives_ok($$set constraints all immediate$$, 'reorder_curriculum: the new positions satisfy the unique constraints');
set constraints all deferred;
select pg_temp.as_pg();
select is((select string_agg(title, ',' order by position) from public.modules where course_id = 'e0000000-0000-0000-0000-000000000001'), 'mp2,mp1', 'reorder_curriculum: modules were reordered');
select is((select string_agg(title, ',' order by position) from public.lessons where module_id = 'f0000000-0000-0000-0000-000000000001'), 'p5,p4,p3,p2,p1', 'reorder_curriculum: lessons were reordered');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select lives_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000001', '[{"id": "f0000000-0000-0000-0000-000000000002", "lesson_ids": ["10000000-0000-0000-0000-000000000007"]}, {"id": "f0000000-0000-0000-0000-000000000001", "lesson_ids": ["10000000-0000-0000-0000-000000000006", "10000000-0000-0000-0000-000000000005", "10000000-0000-0000-0000-000000000004", "10000000-0000-0000-0000-000000000003", "10000000-0000-0000-0000-000000000002", "10000000-0000-0000-0000-000000000001"]}]')$$, 'reorder_curriculum: a lesson can move to another module');
select lives_ok($$set constraints all immediate$$, 'reorder_curriculum: the move satisfies the unique constraints');
select pg_temp.as_pg();
select is((select module_id from public.lessons where id = '10000000-0000-0000-0000-000000000006'), 'f0000000-0000-0000-0000-000000000001'::uuid, 'reorder_curriculum: the lesson now belongs to the new module');
select is((select course_id from public.lessons where id = '10000000-0000-0000-0000-000000000006'), 'e0000000-0000-0000-0000-000000000001'::uuid, 'reorder_curriculum: the lesson stays in the same course');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select lives_ok($$select public.reorder_curriculum('e0000000-0000-0000-0000-000000000005', '[{"id": "f0000000-0000-0000-0000-000000000006", "lesson_ids": ["10000000-0000-0000-0000-00000000000c"]}]')$$, 'reorder_curriculum: an admin can reorder any course');

-- ================================================================ course_analytics
select pg_temp.as_pg();
update public.lesson_progress set status = 'completed' where user_id = 'cccccccc-0000-0000-0000-000000000001' and lesson_id = '10000000-0000-0000-0000-000000000003';
insert into public.lesson_progress (user_id, lesson_id, status) values ('cccccccc-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'completed'), ('cccccccc-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'in_progress');
insert into public.quiz_attempts (user_id, lesson_id, answers, score, passed) values ('cccccccc-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', '{}', 75, false), ('cccccccc-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', '{}', 100, true);
delete from public.quiz_attempts where user_id = 'cccccccc-0000-0000-0000-000000000001';
select pg_temp.as_anon();
select throws_ok($$select public.course_analytics('e0000000-0000-0000-0000-000000000001')$$, '42501', 'permission denied for function course_analytics', 'course_analytics: anon cannot call it');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select throws_ok($$select public.course_analytics('e0000000-0000-0000-0000-000000000001')$$, '42501', 'You can only view analytics for your own courses', 'course_analytics: a learner cannot view analytics');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select throws_ok($$select public.course_analytics('e0000000-0000-0000-0000-000000000001')$$, '42501', 'You can only view analytics for your own courses', 'course_analytics: another instructor cannot view analytics');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select throws_ok($$select public.course_analytics('e0000000-0000-0000-0000-000000000001')$$, '42501', 'You can only view analytics for your own courses', 'course_analytics: a suspended instructor of another course cannot view analytics');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select set_config('pt.r', public.course_analytics('e0000000-0000-0000-0000-000000000001')::text, true);
select is(current_setting('pt.r')::jsonb ->> 'enrolled', '2', 'course_analytics: the owner sees the enrolled count');
select is(current_setting('pt.r')::jsonb ->> 'completed', '0', 'course_analytics: the owner sees the completed count');
select is(jsonb_array_length(current_setting('pt.r')::jsonb -> 'lessons'), 7, 'course_analytics: one entry per lesson');
select is((select e ->> 'started' || '/' || (e ->> 'completed') from jsonb_array_elements(current_setting('pt.r')::jsonb -> 'lessons') e where e ->> 'title' = 'p2'), '2/1', 'course_analytics: per-lesson started and completed counts');
select is(current_setting('pt.r')::jsonb -> 'quiz_scores', '[{"bucket": 70, "count": 1}, {"bucket": 90, "count": 1}]'::jsonb, 'course_analytics: score histogram buckets');
select is(current_setting('pt.r')::jsonb -> 'enrollments_by_week' -> 0 ->> 'count', '2', 'course_analytics: enrollments by week');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(public.course_analytics('e0000000-0000-0000-0000-000000000001') ->> 'enrolled', '2', 'course_analytics: an admin can view any course');
select is(public.course_analytics('ffffffff-0000-0000-0000-000000000000') ->> 'enrolled', '0', 'course_analytics: an unknown course is empty for an admin');

-- ================================================================ platform_report
select pg_temp.as_anon();
select throws_ok($$select public.platform_report(now() - interval '1 day', now() + interval '1 day')$$, '42501', 'permission denied for function platform_report', 'platform_report: anon cannot call it');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select throws_ok($$select public.platform_report(now() - interval '1 day', now() + interval '1 day')$$, '42501', 'Only admins can view platform reports', 'platform_report: a learner cannot call it');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select throws_ok($$select public.platform_report(now() - interval '1 day', now() + interval '1 day')$$, '42501', 'Only admins can view platform reports', 'platform_report: an instructor cannot call it');
-- The report lists only the 10 most enrolled courses, and demo courses count too.
select pg_temp.as_pg();
update public.courses set enrollment_count = 1000000 where slug = 'pt-arch';
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select set_config('pt.r', public.platform_report(now() - interval '1 day', now() + interval '1 day')::text, true);
select is(array(select k from jsonb_object_keys(current_setting('pt.r')::jsonb) k order by k collate "C"),
  array['active_30d', 'active_7d', 'completions', 'enrollments', 'signups_by_week', 'top_courses'], 'platform_report: an admin gets the report');
select ok((current_setting('pt.r')::jsonb ->> 'enrollments')::int >= 4, 'platform_report: counts enrollments in range');
select ok(exists (select 1 from jsonb_array_elements(current_setting('pt.r')::jsonb -> 'top_courses') c where c ->> 'slug' = 'pt-arch' and c ->> 'status' = 'archived'), 'platform_report: top courses include archived courses, with their status');
select ok(not exists (select 1 from jsonb_array_elements(current_setting('pt.r')::jsonb -> 'top_courses') c where c ->> 'slug' in ('pt-draft', 'pt-rev')), 'platform_report: top courses leave out drafts and courses in review');
select is((public.platform_report(now() + interval '1 day', now() + interval '2 days') ->> 'enrollments')::int, 0, 'platform_report: an empty range has no enrollments');

-- ================================================================ verify_certificate
select pg_temp.as_pg();
insert into public.certificates (user_id, course_id, code) values ('cccccccc-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'PTCERT0001');
select pg_temp.as_anon();
select is((select learner_name || '|' || course_title || '|' || instructor_name from public.verify_certificate('PTCERT0001')), 'PT Learner One|PT Published|PT Instructor One', 'verify_certificate: anon can verify a code');
select ok((select issued_at is not null from public.verify_certificate('PTCERT0001')), 'verify_certificate: returns the issue date');
select is(array(select k from public.verify_certificate('PTCERT0001') v, jsonb_object_keys(to_jsonb(v)) k order by k collate "C"),
  array['course_title', 'instructor_name', 'issued_at', 'learner_name'], 'verify_certificate: exposes only name, course, instructor and date');
select is((select count(*)::int from public.verify_certificate('  ptcert0001 ')), 1, 'verify_certificate: the code is case- and whitespace-insensitive');
select is((select count(*)::int from public.verify_certificate('PTCERT9999')), 0, 'verify_certificate: an unknown code returns nothing');
select is((select count(*)::int from public.verify_certificate('')), 0, 'verify_certificate: an empty code returns nothing');
select is(pg_temp.cnt($$select 1 from public.certificates$$), 0, 'verify_certificate: anon still cannot read the certificates table');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is((select count(*)::int from public.verify_certificate('PTCERT0001')), 1, 'verify_certificate: a signed-in stranger can verify a code too');

-- ================================================================ save_quiz
select pg_temp.as_anon();
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 70, 0, '[]')$$, '42501', 'permission denied for function save_quiz', 'save_quiz: anon cannot call it');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 70, 0, '[]')$$, '42501', 'You can only edit quizzes in your own courses', 'save_quiz: a learner cannot edit a quiz');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 70, 0, '[]')$$, '42501', 'You can only edit quizzes in your own courses', 'save_quiz: another instructor cannot edit the quiz');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 70, 0, '[]')$$, '42501', 'You can only edit quizzes in your own courses', 'save_quiz: a suspended instructor cannot edit someone else''s quiz');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000002', 70, 0, '[]')$$, 'P0002', 'Quiz not found', 'save_quiz: only quiz lessons can be saved');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 70, 0, '[]')$$, '23514', 'A quiz needs between 1 and 30 questions', 'save_quiz: an empty quiz is refused');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 70, 0, '{}')$$, '23514', 'A quiz needs between 1 and 30 questions', 'save_quiz: the questions must be an array');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 70, 0, (select jsonb_agg('{"prompt":"x","kind":"true_false","options":[{"id":"t","text":"T"},{"id":"f","text":"F"}],"correct":["t"]}'::jsonb) from generate_series(1, 31)))$$,
  '23514', 'A quiz needs between 1 and 30 questions', 'save_quiz: more than 30 questions are refused');
select is(public.save_quiz('10000000-0000-0000-0000-000000000003', 80, 3, '[
  {"prompt":"first","kind":"single","options":[{"id":"a","text":"A"},{"id":"b","text":"B"}],"correct":["b"],"explanation":"because"},
  {"prompt":"second","kind":"multi","options":[{"id":"a","text":"A"},{"id":"b","text":"B"},{"id":"c","text":"C"}],"correct":["a","c"]}
]'), 2, 'save_quiz: an owner can replace a quiz and gets the question count back');
select pg_temp.as_pg();
select is((select string_agg(prompt, ',' order by position) from public.quiz_questions where lesson_id = '10000000-0000-0000-0000-000000000003'), 'first,second', 'save_quiz: new questions are stored in order');
select is((select count(*)::int from public.quiz_questions where id in ('20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002')), 0, 'save_quiz: the old questions were replaced');
select is((select string_agg(array_to_string(k.correct_ids, '+'), ',' order by q.position) from public.quiz_keys k join public.quiz_questions q on q.id = k.question_id where q.lesson_id = '10000000-0000-0000-0000-000000000003'), 'b,a+c', 'save_quiz: answer keys are stored');
select ok((select pass_score = 80 and max_attempts = 3 from public.lessons where id = '10000000-0000-0000-0000-000000000003'), 'save_quiz: pass score and attempt limit are saved');
select is((select explanation from public.quiz_questions where lesson_id = '10000000-0000-0000-0000-000000000003' and prompt = 'second'), null, 'save_quiz: an empty explanation is stored as null');

-- atomic: an invalid question rolls back everything, including the pass score
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 10, 9, '[
  {"prompt":"keep me not","kind":"single","options":[{"id":"a","text":"A"},{"id":"b","text":"B"}],"correct":["a"]},
  {"prompt":"broken","kind":"single","options":[{"id":"a","text":"A"},{"id":"b","text":"B"}],"correct":["z"]}
]')$$, '23514', 'Question 2 needs at least one correct answer chosen from its options', 'save_quiz: a correct answer outside the options is refused');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 10, 9, '[
  {"prompt":"two answers","kind":"single","options":[{"id":"a","text":"A"},{"id":"b","text":"B"}],"correct":["a","b"]}
]')$$, '23514', 'Question 1 allows only one correct answer', 'save_quiz: a single-answer question cannot have two correct answers');
select throws_ok($$select public.save_quiz('10000000-0000-0000-0000-000000000003', 10, 9, '[
  {"prompt":"no key","kind":"single","options":[{"id":"a","text":"A"},{"id":"b","text":"B"}],"correct":[]}
]')$$, '23514', 'Question 1 needs at least one correct answer chosen from its options', 'save_quiz: a question without a correct answer is refused');
select pg_temp.as_pg();
select is((select string_agg(prompt, ',' order by position) from public.quiz_questions where lesson_id = '10000000-0000-0000-0000-000000000003'), 'first,second', 'save_quiz: a failed save leaves the previous questions in place');
select is((select count(*)::int from public.quiz_keys k join public.quiz_questions q on q.id = k.question_id where q.lesson_id = '10000000-0000-0000-0000-000000000003'), 2, 'save_quiz: a failed save leaves the previous keys in place');
select ok((select pass_score = 80 and max_attempts = 3 from public.lessons where id = '10000000-0000-0000-0000-000000000003'), 'save_quiz: a failed save leaves the pass score and attempt limit unchanged');

select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select prompt from public.quiz_questions where lesson_id = '10000000-0000-0000-0000-000000000003'$$), 'first,second', 'save_quiz: an enrolled learner can read the saved questions');
select is(pg_temp.cnt($$select 1 from public.quiz_keys$$), 0, 'save_quiz: but never the keys');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(public.save_quiz('10000000-0000-0000-0000-000000000004', 60, 0, '[{"prompt":"admin q","kind":"true_false","options":[{"id":"t","text":"True"},{"id":"f","text":"False"}],"correct":["f"]}]'), 1, 'save_quiz: an admin can edit any quiz');

-- ================================================================ admin_list_users
select pg_temp.as_anon();
select throws_ok($$select * from public.admin_list_users()$$, '42501', 'permission denied for function admin_list_users', 'admin_list_users: anon cannot call it');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select throws_ok($$select * from public.admin_list_users()$$, '42501', 'Only admins can list users', 'admin_list_users: a learner cannot list users');
select throws_ok($$select email from auth.users$$, '42501', null, 'admin_list_users: auth.users is not readable by a learner');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select throws_ok($$select * from public.admin_list_users()$$, '42501', 'Only admins can list users', 'admin_list_users: an instructor cannot list users');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select email from public.admin_list_users('pt.test')$$), 'admin@pt.test,ins1@pt.test,ins2@pt.test,ins3@pt.test,l1@pt.test,l2@pt.test,l3@pt.test', 'admin_list_users: an admin sees emails');
select is((select max(total_count) from public.admin_list_users('pt.test')), 7::bigint, 'admin_list_users: total_count counts all matches');
select is(pg_temp.vals($$select full_name from public.admin_list_users('PT Learner')$$), 'PT Learner One,PT Learner Three,PT Learner Two', 'admin_list_users: search matches names');
select is(pg_temp.vals($$select email from public.admin_list_users('pt.test', 'instructor')$$), 'ins1@pt.test,ins2@pt.test,ins3@pt.test', 'admin_list_users: filters by role');
select is(pg_temp.vals($$select email from public.admin_list_users('pt.test', null, true)$$), 'ins3@pt.test,l3@pt.test', 'admin_list_users: filters by suspension');
select is(pg_temp.cnt($$select 1 from public.admin_list_users('pt.test', null, null, 2, 0)$$), 2, 'admin_list_users: honours the page size');
select is((select max(total_count) from public.admin_list_users('pt.test', null, null, 2, 0)), 7::bigint, 'admin_list_users: total_count ignores paging');
select is(pg_temp.cnt($$select 1 from public.admin_list_users('pt.test', null, null, 2, 6)$$), 1, 'admin_list_users: honours the offset');
select is((select enrollments from public.admin_list_users('l1@pt.test')), 3::bigint, 'admin_list_users: counts enrollments');
select pg_temp.as_anon();
select is((select to_jsonb(p) ? 'email' from public.profiles p limit 1), false, 'admin_list_users: public profiles carry no email');
select pg_temp.as_pg();
select is((select to_jsonb(p) ? 'email' from public.profile_private p limit 1), false, 'admin_list_users: private profile rows carry no email either');

select * from finish();
rollback;
