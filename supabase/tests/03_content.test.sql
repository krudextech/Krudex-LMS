-- pgTAP: 03_content (docs/TRD.md section 5). Fixtures are created inside the transaction and rolled back; no seed data is used.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(94);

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

-- ================================================================ modules and lessons: visibility follows the course
select pg_temp.as_anon();
select is(pg_temp.vals($$select title from public.modules where id::text like 'f0000000-%'$$), 'mc,mo,mp1,mp2', 'modules: anon sees the syllabus of published courses only');
select is(pg_temp.vals($$select title from public.lessons where id::text like '10000000-%'$$), 'c1,c2,ot,p1,p2,p3,p4,p5,p6,p7', 'lessons: anon sees titles of published courses only');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select title from public.lessons where id::text like '10000000-%'$$), 'c1,c2,ot,p1,p2,p3,p4,p5,p6,p7', 'lessons: a learner who is not enrolled sees published courses only');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select title from public.modules where id::text like 'f0000000-%'$$), 'ma,mc,mo,mp1,mp2', 'modules: an enrolled learner also sees their archived course');
select is(pg_temp.vals($$select title from public.lessons where id::text like '10000000-%'$$), 'ar,c1,c2,ot,p1,p2,p3,p4,p5,p6,p7', 'lessons: an enrolled learner also sees their archived course');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select title from public.modules where id::text like 'f0000000-%'$$), 'ma,mc,md,mo,mp1,mp2', 'modules: an instructor sees their drafts and archived courses');
select is(pg_temp.vals($$select title from public.lessons where id::text like '10000000-%'$$), 'ar,c1,c2,dr,ot,p1,p2,p3,p4,p5,p6,p7', 'lessons: an instructor sees their drafts and archived courses');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select title from public.lessons where id::text like '10000000-%'$$), 'c1,c2,ot,p1,p2,p3,p4,p5,p6,p7', 'lessons: another instructor does not see the first instructor''s draft or archived lessons');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select title from public.modules where id::text like 'f0000000-%'$$), 'ma,mc,md,mo,mp1,mp2,ms', 'modules: an admin sees every module');
select is(pg_temp.vals($$select title from public.lessons where id::text like '10000000-%'$$), 'ar,c1,c2,dr,ot,p1,p2,p3,p4,p5,p6,p7', 'lessons: an admin sees every lesson');

-- ================================================================ lesson_content: preview / enrolled / owner / admin
select pg_temp.as_anon();
select is(pg_temp.vals($$select body_md from public.lesson_content where lesson_id::text like '10000000-%'$$), 'b-p1', 'lesson_content: anon reads only preview lessons of published courses');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select body_md from public.lesson_content where lesson_id::text like '10000000-%'$$), 'b-p1', 'lesson_content: a learner who is not enrolled reads only the preview lesson');
select is(pg_temp.cnt($$select 1 from public.lesson_content where lesson_id = '10000000-0000-0000-0000-000000000009'$$), 0, 'lesson_content: a learner who is not enrolled cannot read an archived course');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select body_md from public.lesson_content where lesson_id::text like '10000000-%'$$), 'b-ar,b-c1,b-c2,b-p1,b-p2,b-p6', 'lesson_content: an enrolled learner reads their courses, including the archived one, and nothing else');
select is(pg_temp.cnt($$select 1 from public.lesson_content where lesson_id = '10000000-0000-0000-0000-000000000009'$$), 1, 'lesson_content: an enrolled learner keeps access to an archived course');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select is(pg_temp.vals($$select body_md from public.lesson_content where lesson_id::text like '10000000-%'$$), 'b-p1,b-p2,b-p6', 'lesson_content: a suspended learner keeps read access to the course they are enrolled in');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select body_md from public.lesson_content where lesson_id::text like '10000000-%'$$), 'b-ar,b-c1,b-c2,b-dr,b-p1,b-p2,b-p6', 'lesson_content: an instructor reads all of their own courses, drafts included');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select body_md from public.lesson_content where lesson_id::text like '10000000-%'$$), 'b-ot,b-p1', 'lesson_content: another instructor reads their own course and previews only');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select body_md from public.lesson_content where lesson_id::text like '10000000-%'$$), 'b-ar,b-c1,b-c2,b-dr,b-ot,b-p1,b-p2,b-p6', 'lesson_content: an admin reads everything');

-- ================================================================ lesson_resources
select pg_temp.as_anon();
select is(pg_temp.vals($$select name from public.lesson_resources where id::text like '30000000-%'$$), 'r-p1', 'lesson_resources: anon sees preview resources only');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select name from public.lesson_resources where id::text like '30000000-%'$$), 'r-p1', 'lesson_resources: a learner who is not enrolled sees preview resources only');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select name from public.lesson_resources where id::text like '30000000-%'$$), 'r-p1,r-p2', 'lesson_resources: an enrolled learner sees all resources');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select name from public.lesson_resources where id::text like '30000000-%'$$), 'r-p1', 'lesson_resources: another instructor sees preview resources only');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select name from public.lesson_resources where id::text like '30000000-%'$$), 'r-p1,r-p2', 'lesson_resources: the owner sees all resources');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select name from public.lesson_resources where id::text like '30000000-%'$$), 'r-p1,r-p2', 'lesson_resources: an admin sees all resources');

-- ================================================================ quiz_questions and quiz_keys
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.quiz_questions where id::text like '20000000-%'$$), 0, 'quiz_questions: anon sees none (quiz lessons are not previews)');
select is(pg_temp.cnt($$select 1 from public.quiz_keys$$), 0, 'quiz_keys: anon sees none');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.quiz_questions where id::text like '20000000-%'$$), 0, 'quiz_questions: a learner who is not enrolled sees none');
select is(pg_temp.cnt($$select 1 from public.quiz_keys$$), 0, 'quiz_keys: a learner who is not enrolled sees none');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select prompt from public.quiz_questions where id::text like '20000000-%'$$), 'q31,q32,q41', 'quiz_questions: an enrolled learner can read the questions');
select is(pg_temp.cnt($$select 1 from public.quiz_keys$$), 0, 'quiz_keys: an enrolled learner can never read the answer keys');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.quiz_questions where id::text like '20000000-%'$$), 0, 'quiz_questions: another instructor sees none');
select is(pg_temp.cnt($$select 1 from public.quiz_keys$$), 0, 'quiz_keys: another instructor cannot read the first instructor''s keys');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.quiz_questions where id::text like '20000000-%'$$), 3, 'quiz_questions: the owner sees their questions');
select is(pg_temp.cnt($$select 1 from public.quiz_keys where question_id::text like '20000000-%'$$), 3, 'quiz_keys: the owner reads their answer keys');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.quiz_keys where question_id::text like '20000000-%'$$), 3, 'quiz_keys: an admin reads the answer keys');

-- ================================================================ modules: writes
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select lives_ok($$insert into public.modules (id, course_id, title, position) values ('f1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', 'new module', 5)$$, 'modules: an owner can add a module');
select pg_temp.rls_denied($$insert into public.modules (course_id, title, position) values ('e0000000-0000-0000-0000-000000000005', 'forged', 9)$$, 'modules: an instructor cannot add a module to someone else''s course');
select is(pg_temp.affected($$update public.modules set title = 'mp1 renamed' where id = 'f0000000-0000-0000-0000-000000000001'$$), 1, 'modules: an owner can rename a module');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.affected($$update public.modules set title = 'Hacked' where id = 'f0000000-0000-0000-0000-000000000001'$$), 0, 'modules: another instructor cannot rename the module');
select is(pg_temp.affected($$delete from public.modules where id = 'f0000000-0000-0000-0000-000000000002'$$), 0, 'modules: another instructor cannot delete the module');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.modules (course_id, title, position) values ('e0000000-0000-0000-0000-000000000001', 'learner module', 9)$$, 'modules: a learner cannot add a module');
select is(pg_temp.affected($$update public.modules set title = 'Hacked' where id = 'f0000000-0000-0000-0000-000000000001'$$), 0, 'modules: a learner cannot rename a module');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.modules (course_id, title, position) values ('e0000000-0000-0000-0000-000000000001', 'anon module', 9)$$, 'modules: anon cannot add a module');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.modules (course_id, title, position) values ('e0000000-0000-0000-0000-000000000008', 'suspended module', 9)$$, 'modules: a suspended owner cannot add a module');
select is(pg_temp.affected($$update public.modules set title = 'Suspended edit' where id = 'f0000000-0000-0000-0000-000000000007'$$), 0, 'modules: a suspended owner cannot edit a module');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select lives_ok($$insert into public.modules (course_id, title, position) values ('e0000000-0000-0000-0000-000000000005', 'admin module', 9)$$, 'modules: an admin can add a module to any course');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.modules where id = 'f1000000-0000-0000-0000-000000000001'$$), 1, 'modules: an owner can delete a module');
select pg_temp.as_pg();
select is((select title from public.modules where id = 'f0000000-0000-0000-0000-000000000001'), 'mp1 renamed', 'modules: only the owner''s rename was applied');
select is((select count(*)::int from public.modules where id = 'f0000000-0000-0000-0000-000000000002'), 1, 'modules: the denied delete left the module in place');

-- ================================================================ lessons: writes and the derived course_id
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select lives_ok($$insert into public.lessons (id, module_id, course_id, title, kind, position) values ('a2000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000005', 'new lesson', 'article', 3)$$, 'lessons: an owner can add a lesson');
select pg_temp.as_pg();
select is((select course_id from public.lessons where id = 'a2000000-0000-0000-0000-000000000001'), 'e0000000-0000-0000-0000-000000000002'::uuid, 'lessons: course_id is derived from the module, never trusted from the client');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.lessons (module_id, title, kind, position) values ('f0000000-0000-0000-0000-000000000006', 'forged', 'article', 9)$$, 'lessons: an instructor cannot add a lesson to someone else''s module');
select throws_ok($$insert into public.lessons (module_id, title, kind, position) values ('ffffffff-0000-0000-0000-000000000000', 'orphan', 'article', 0)$$, 'P0002', 'Module not found', 'lessons: a lesson needs an existing module');
select pg_temp.rls_denied($$update public.lessons set module_id = 'f0000000-0000-0000-0000-000000000006' where id = 'a2000000-0000-0000-0000-000000000001'$$, 'lessons: an instructor cannot move a lesson into someone else''s course');
select is(pg_temp.affected($$update public.lessons set title = 'p2 renamed' where id = '10000000-0000-0000-0000-000000000002'$$), 1, 'lessons: an owner can edit a lesson');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.affected($$update public.lessons set title = 'Hacked' where id = '10000000-0000-0000-0000-000000000002'$$), 0, 'lessons: another instructor cannot edit the lesson');
select is(pg_temp.affected($$delete from public.lessons where id = '10000000-0000-0000-0000-000000000002'$$), 0, 'lessons: another instructor cannot delete the lesson');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.lessons (module_id, title, kind, position) values ('f0000000-0000-0000-0000-000000000001', 'learner lesson', 'article', 9)$$, 'lessons: a learner cannot add a lesson');
select is(pg_temp.affected($$update public.lessons set title = 'Hacked' where id = '10000000-0000-0000-0000-000000000002'$$), 0, 'lessons: a learner cannot edit a lesson');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.lessons (module_id, title, kind, position) values ('f0000000-0000-0000-0000-000000000001', 'anon lesson', 'article', 9)$$, 'lessons: anon cannot add a lesson');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.lessons (module_id, title, kind, position) values ('f0000000-0000-0000-0000-000000000007', 'suspended lesson', 'article', 0)$$, 'lessons: a suspended owner cannot add a lesson');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.lessons set title = 'ot renamed' where id = '10000000-0000-0000-0000-00000000000c'$$), 1, 'lessons: an admin can edit any lesson');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.lessons where id = 'a2000000-0000-0000-0000-000000000001'$$), 1, 'lessons: an owner can delete a lesson');
select pg_temp.as_pg();
select is((select title from public.lessons where id = '10000000-0000-0000-0000-000000000002'), 'p2 renamed', 'lessons: only the owner''s edit was applied');
select is((select count(*)::int from public.lessons where id = '10000000-0000-0000-0000-000000000002'), 1, 'lessons: the denied delete left the lesson in place');

-- ================================================================ lesson_content: writes
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.lesson_content set body_md = 'b-p2 edited' where lesson_id = '10000000-0000-0000-0000-000000000002'$$), 1, 'lesson_content: an owner can edit a lesson body');
select lives_ok($$insert into public.lesson_content (lesson_id, body_md) values ('10000000-0000-0000-0000-000000000003', 'b-p3')$$, 'lesson_content: an owner can add a lesson body');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.affected($$update public.lesson_content set body_md = 'Hacked' where lesson_id = '10000000-0000-0000-0000-000000000001'$$), 0, 'lesson_content: another instructor cannot edit a previewable body');
select pg_temp.rls_denied($$insert into public.lesson_content (lesson_id, body_md) values ('10000000-0000-0000-0000-000000000004', 'forged')$$, 'lesson_content: another instructor cannot add a body to the lesson');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.lesson_content set body_md = 'Hacked' where lesson_id = '10000000-0000-0000-0000-000000000002'$$), 0, 'lesson_content: an enrolled learner cannot edit a body');
select pg_temp.rls_denied($$insert into public.lesson_content (lesson_id, body_md) values ('10000000-0000-0000-0000-000000000004', 'forged')$$, 'lesson_content: a learner cannot add a body');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.lesson_content (lesson_id, body_md) values ('10000000-0000-0000-0000-000000000004', 'forged')$$, 'lesson_content: anon cannot add a body');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.lesson_content set body_md = 'b-ot admin' where lesson_id = '10000000-0000-0000-0000-00000000000c'$$), 1, 'lesson_content: an admin can edit any body');
select pg_temp.as_pg();
select is((select body_md from public.lesson_content where lesson_id = '10000000-0000-0000-0000-000000000001'), 'b-p1', 'lesson_content: the denied edits left the body unchanged');

-- ================================================================ lesson_resources: writes
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select lives_ok($$insert into public.lesson_resources (id, lesson_id, name, file_path, size_bytes) values ('a3000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'new file', 'x/y.pdf', 5)$$, 'lesson_resources: an owner can attach a file');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.lesson_resources (lesson_id, name, file_path, size_bytes) values ('10000000-0000-0000-0000-000000000002', 'forged', 'x/y.pdf', 5)$$, 'lesson_resources: another instructor cannot attach a file');
select is(pg_temp.affected($$delete from public.lesson_resources where id = '30000000-0000-0000-0000-000000000001'$$), 0, 'lesson_resources: another instructor cannot delete a file');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.lesson_resources (lesson_id, name, file_path, size_bytes) values ('10000000-0000-0000-0000-000000000002', 'forged', 'x/y.pdf', 5)$$, 'lesson_resources: a learner cannot attach a file');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select lives_ok($$insert into public.lesson_resources (lesson_id, name, file_path, size_bytes) values ('10000000-0000-0000-0000-00000000000c', 'admin file', 'x/y.pdf', 5)$$, 'lesson_resources: an admin can attach a file to any lesson');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.lesson_resources where id = 'a3000000-0000-0000-0000-000000000001'$$), 1, 'lesson_resources: an owner can delete a file');

-- ================================================================ quiz_questions and quiz_keys: writes
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select lives_ok($$insert into public.quiz_questions (id, lesson_id, position, prompt, kind, options)
  values ('a4000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 5, 'new question', 'true_false', '[{"id":"t","text":"True"},{"id":"f","text":"False"}]')$$, 'quiz_questions: an owner can add a question');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.quiz_questions (lesson_id, position, prompt, kind, options)
  values ('10000000-0000-0000-0000-000000000003', 6, 'forged', 'true_false', '[{"id":"t","text":"True"},{"id":"f","text":"False"}]')$$, 'quiz_questions: another instructor cannot add a question');
select pg_temp.rls_denied($$insert into public.quiz_keys (question_id, correct_ids) values ('a4000000-0000-0000-0000-000000000001', '{t}')$$, 'quiz_keys: another instructor cannot add a key');
select is(pg_temp.affected($$update public.quiz_keys set correct_ids = '{b}' where question_id = '20000000-0000-0000-0000-000000000001'$$), 0, 'quiz_keys: another instructor cannot change a key');
select is(pg_temp.affected($$update public.quiz_questions set prompt = 'Hacked' where id = '20000000-0000-0000-0000-000000000001'$$), 0, 'quiz_questions: another instructor cannot edit a question');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.quiz_keys (question_id, correct_ids) values ('a4000000-0000-0000-0000-000000000001', '{t}')$$, 'quiz_keys: a learner cannot add a key');
select is(pg_temp.affected($$update public.quiz_keys set correct_ids = '{b}' where question_id = '20000000-0000-0000-0000-000000000001'$$), 0, 'quiz_keys: a learner cannot change a key');
select is(pg_temp.affected($$delete from public.quiz_keys where question_id = '20000000-0000-0000-0000-000000000001'$$), 0, 'quiz_keys: a learner cannot delete a key');
select pg_temp.rls_denied($$insert into public.quiz_questions (lesson_id, position, prompt, kind, options)
  values ('10000000-0000-0000-0000-000000000003', 7, 'forged', 'true_false', '[{"id":"t","text":"True"},{"id":"f","text":"False"}]')$$, 'quiz_questions: a learner cannot add a question');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select lives_ok($$insert into public.quiz_keys (question_id, correct_ids) values ('a4000000-0000-0000-0000-000000000001', '{t}')$$, 'quiz_keys: an owner can add a key');
select is(pg_temp.affected($$update public.quiz_keys set correct_ids = '{a,b}' where question_id = '20000000-0000-0000-0000-000000000001'$$), 1, 'quiz_keys: an owner can change a key');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.quiz_keys set correct_ids = '{a}' where question_id = '20000000-0000-0000-0000-000000000001'$$), 1, 'quiz_keys: an admin can change a key');
select pg_temp.as_pg();
select is((select correct_ids from public.quiz_keys where question_id = '20000000-0000-0000-0000-000000000002'), '{a,c}'::text[], 'quiz_keys: denied writes left other keys unchanged');

select * from finish();
rollback;
