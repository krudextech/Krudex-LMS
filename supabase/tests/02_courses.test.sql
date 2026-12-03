-- pgTAP: 02_courses (docs/TRD.md section 5). Fixtures are created inside the transaction and rolled back; no seed data is used.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(76);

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

-- ================================================================ categories
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.categories where slug = 'pt-cat'$$), 1, 'categories: anon can read');
select pg_temp.rls_denied($$insert into public.categories (slug, name) values ('pt-anon', 'Anon Category')$$, 'categories: anon cannot insert');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.categories where slug = 'pt-cat'$$), 1, 'categories: a learner can read');
select pg_temp.rls_denied($$insert into public.categories (slug, name) values ('pt-learner', 'Learner Category')$$, 'categories: a learner cannot insert');
select is(pg_temp.affected($$update public.categories set name = 'Hacked' where slug = 'pt-cat'$$), 0, 'categories: a learner cannot update');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.categories (slug, name) values ('pt-instr', 'Instructor Category')$$, 'categories: an instructor cannot insert');
select is(pg_temp.affected($$delete from public.categories where slug = 'pt-cat'$$), 0, 'categories: an instructor cannot delete');
select pg_temp.as_pg();
select is((select name from public.categories where slug = 'pt-cat'), 'PT Category', 'categories: denied writes left the row unchanged');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select lives_ok($$insert into public.categories (id, slug, name) values ('90000000-0000-0000-0000-000000000002', 'pt-admin', 'Admin Category')$$, 'categories: an admin can insert');
select is(pg_temp.affected($$update public.categories set name = 'Admin Renamed' where slug = 'pt-admin'$$), 1, 'categories: an admin can update');
select is(pg_temp.affected($$delete from public.categories where slug = 'pt-admin'$$), 1, 'categories: an admin can delete');

-- ================================================================ courses: visibility by status and role
select pg_temp.as_anon();
select is(pg_temp.vals($$select slug from public.courses where slug like 'pt-%'$$), 'pt-comp,pt-oth,pt-pub', 'courses: anon sees only published courses');
select is(pg_temp.vals($$select slug from public.course_cards where slug like 'pt-%'$$), 'pt-comp,pt-oth,pt-pub', 'course_cards: anon sees only published courses');
select is((select lesson_count from public.course_cards where slug = 'pt-pub'), 7, 'course_cards: the syllabus size is visible to anon');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select slug from public.courses where slug like 'pt-%'$$), 'pt-comp,pt-oth,pt-pub', 'courses: a learner who is not enrolled sees only published courses');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select slug from public.courses where slug like 'pt-%'$$), 'pt-arch,pt-comp,pt-oth,pt-pub', 'courses: an enrolled learner also keeps their archived course');
select is(pg_temp.vals($$select slug from public.course_cards where slug like 'pt-%'$$), 'pt-arch,pt-comp,pt-oth,pt-pub', 'course_cards: follows the same visibility');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select is(pg_temp.vals($$select slug from public.courses where slug like 'pt-%'$$), 'pt-comp,pt-oth,pt-pub', 'courses: a suspended learner can still read the catalog');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select slug from public.courses where slug like 'pt-%'$$), 'pt-arch,pt-comp,pt-draft,pt-oth,pt-pub,pt-rev', 'courses: an instructor sees published courses plus all of their own');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select slug from public.courses where slug like 'pt-%'$$), 'pt-comp,pt-draft2,pt-oth,pt-pub', 'courses: another instructor does not see the first instructor''s drafts');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select slug from public.courses where slug like 'pt-%'$$), 'pt-arch,pt-comp,pt-draft,pt-draft2,pt-oth,pt-pub,pt-rev,pt-susp', 'courses: an admin sees every course');

-- ================================================================ courses: insert
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select lives_ok($$insert into public.courses (id, instructor_id, slug, title, status, published_at, review_note, enrollment_count)
  values ('e1000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'pt-new', 'PT New Course', 'published', now(), 'forged note', 99)$$, 'courses: an instructor can create a course');
select pg_temp.as_pg();
select ok((select status = 'draft' and published_at is null and review_note is null and enrollment_count = 0 from public.courses where id = 'e1000000-0000-0000-0000-000000000001'),
  'courses: an instructor insert is forced to draft with no publish date, note or count');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.courses (instructor_id, slug, title) values ('bbbbbbbb-0000-0000-0000-000000000002', 'pt-forged-owner', 'Forged Owner')$$, 'courses: an instructor cannot create a course for someone else');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.courses (instructor_id, slug, title) values ('cccccccc-0000-0000-0000-000000000001', 'pt-learner-course', 'Learner Course')$$, 'courses: a learner cannot create a course');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.courses (instructor_id, slug, title) values ('bbbbbbbb-0000-0000-0000-000000000003', 'pt-suspended-course', 'Suspended Course')$$, 'courses: a suspended instructor cannot create a course');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.courses (instructor_id, slug, title) values ('bbbbbbbb-0000-0000-0000-000000000001', 'pt-anon-course', 'Anon Course')$$, 'courses: anon cannot create a course');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select lives_ok($$insert into public.courses (id, instructor_id, slug, title, status) values ('e1000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'pt-admin-course', 'Admin Course', 'published')$$, 'courses: an admin can create a course');
select pg_temp.as_pg();
select is((select status::text from public.courses where id = 'e1000000-0000-0000-0000-000000000002'), 'published', 'courses: an admin insert is not forced to draft');

-- ================================================================ courses: update
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.courses set title = 'PT Published Renamed' where id = 'e0000000-0000-0000-0000-000000000001'$$), 1, 'courses: an instructor can edit their own course');
select is(pg_temp.affected($$update public.courses set title = 'Hacked' where id = 'e0000000-0000-0000-0000-000000000005'$$), 0, 'courses: an instructor cannot edit another instructor''s published course');
select is(pg_temp.affected($$update public.courses set title = 'Hacked' where id = 'e0000000-0000-0000-0000-000000000007'$$), 0, 'courses: an instructor cannot edit another instructor''s draft');
select lives_ok($$update public.courses set enrollment_count = 999, review_note = 'forged', published_at = '2000-01-01' where id = 'e0000000-0000-0000-0000-000000000001'$$, 'courses: an instructor update touching admin-only fields is accepted but neutralised');
select throws_ok($$update public.courses set instructor_id = 'bbbbbbbb-0000-0000-0000-000000000002' where id = 'e0000000-0000-0000-0000-000000000001'$$, '42501', 'Course owner cannot be changed', 'courses: an instructor cannot hand a course to someone else');
select throws_ok($$update public.courses set status = 'published' where id = 'e0000000-0000-0000-0000-000000000003'$$, '42501', 'Only an admin can publish, return or archive a course', 'courses: an instructor cannot publish a course in review');
select throws_ok($$update public.courses set status = 'published' where id = 'e0000000-0000-0000-0000-000000000002'$$, '42501', 'Only an admin can publish, return or archive a course', 'courses: an instructor cannot publish a draft directly');
select throws_ok($$update public.courses set status = 'draft' where id = 'e0000000-0000-0000-0000-000000000003'$$, '42501', 'Only an admin can publish, return or archive a course', 'courses: an instructor cannot pull a course out of review');
select throws_ok($$update public.courses set status = 'archived' where id = 'e0000000-0000-0000-0000-000000000001'$$, '42501', 'Only an admin can publish, return or archive a course', 'courses: an instructor cannot archive a published course');
select lives_ok($$update public.courses set status = 'in_review' where id = 'e0000000-0000-0000-0000-000000000002'$$, 'courses: an instructor can submit a draft for review');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.courses set title = 'Hacked' where id = 'e0000000-0000-0000-0000-000000000001'$$), 0, 'courses: a learner cannot edit a course');
select pg_temp.as_anon();
select is(pg_temp.affected($$update public.courses set title = 'Hacked' where id = 'e0000000-0000-0000-0000-000000000001'$$), 0, 'courses: anon cannot edit a course');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select is(pg_temp.affected($$update public.courses set title = 'Suspended Edit' where id = 'e0000000-0000-0000-0000-000000000008'$$), 0, 'courses: a suspended instructor cannot edit their own course');
select pg_temp.as_pg();
select ok((select title = 'PT Published Renamed' and enrollment_count = 2 and review_note is null and published_at > '2001-01-01' from public.courses where id = 'e0000000-0000-0000-0000-000000000001'),
  'courses: the instructor''s own edit was saved and the admin-only fields kept their values');
select is((select title from public.courses where id = 'e0000000-0000-0000-0000-000000000005'), 'PT Other Published', 'courses: the cross-instructor update left the row unchanged');
select is((select status::text from public.courses where id = 'e0000000-0000-0000-0000-000000000002'), 'in_review', 'courses: draft to in_review was saved');
select is((select count(*)::int from public.notifications where user_id = 'bbbbbbbb-0000-0000-0000-000000000001'), 0, 'courses: moving to review sends no notification');
select is((select count(*)::int from public.audit_log where target_id = 'e0000000-0000-0000-0000-000000000002'), 0, 'courses: an instructor submitting for review writes no audit row');

-- ================================================================ courses: admin decisions
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.courses set status = 'published' where id = 'e0000000-0000-0000-0000-000000000003'$$), 1, 'courses: an admin can publish a course in review');
select pg_temp.as_pg();
select ok((select published_at is not null from public.courses where id = 'e0000000-0000-0000-0000-000000000003'), 'courses: publishing stamps published_at');
select is((select count(*)::int from public.notifications where user_id = 'bbbbbbbb-0000-0000-0000-000000000001' and kind = 'course_published' and title = 'PT In Review is live'), 1, 'courses: publishing notifies the instructor');
select is((select count(*)::int from public.audit_log where action = 'course_published' and target_id = 'e0000000-0000-0000-0000-000000000003' and actor_id = 'aaaaaaaa-0000-0000-0000-000000000001' and meta ->> 'from' = 'in_review'), 1, 'courses: publishing writes an audit row');

select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.courses set status = 'draft', review_note = 'Add learning outcomes' where id = 'e0000000-0000-0000-0000-000000000002'$$), 1, 'courses: an admin can return a course to draft with a note');
select pg_temp.as_pg();
select is((select body from public.notifications where user_id = 'bbbbbbbb-0000-0000-0000-000000000001' and kind = 'course_returned'), 'Add learning outcomes', 'courses: returning a course sends the review note to the instructor');
select is((select count(*)::int from public.audit_log where action = 'course_draft' and target_id = 'e0000000-0000-0000-0000-000000000002' and actor_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1, 'courses: returning a course writes an audit row');

update public.courses set published_at = '2020-01-01' where id = 'e0000000-0000-0000-0000-000000000004';
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.courses set status = 'published' where id = 'e0000000-0000-0000-0000-000000000004'$$), 1, 'courses: an admin can republish an archived course');
select is(pg_temp.affected($$update public.courses set status = 'archived', review_note = 'Retired' where id = 'e0000000-0000-0000-0000-000000000006'$$), 1, 'courses: an admin can archive a course');
select pg_temp.as_pg();
select is((select published_at from public.courses where id = 'e0000000-0000-0000-0000-000000000004'), '2020-01-01'::timestamptz, 'courses: republishing keeps the original published_at');
select is((select count(*)::int from public.notifications where user_id = 'bbbbbbbb-0000-0000-0000-000000000001' and kind = 'course_archived' and body = 'Retired'), 1, 'courses: archiving notifies the instructor');
select is((select count(*)::int from public.audit_log where action = 'course_archived' and target_id = 'e0000000-0000-0000-0000-000000000006' and actor_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1, 'courses: archiving writes an audit row');

-- ================================================================ courses: delete
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.courses where id = 'e0000000-0000-0000-0000-000000000001'$$), 0, 'courses: an instructor cannot delete a published course');
select is(pg_temp.affected($$delete from public.courses where id = 'e0000000-0000-0000-0000-000000000002'$$), 1, 'courses: an instructor can delete their own draft');
select is(pg_temp.affected($$delete from public.courses where id = 'e0000000-0000-0000-0000-000000000005'$$), 0, 'courses: an instructor cannot delete another instructor''s course');
select is(pg_temp.affected($$delete from public.courses where id = 'e0000000-0000-0000-0000-000000000007'$$), 0, 'courses: an instructor cannot delete another instructor''s draft');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select is(pg_temp.affected($$delete from public.courses where id = 'e0000000-0000-0000-0000-000000000008'$$), 0, 'courses: a suspended instructor cannot delete their own draft');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.courses where id = 'e0000000-0000-0000-0000-000000000001'$$), 0, 'courses: a learner cannot delete a course');
select pg_temp.as_anon();
select is(pg_temp.affected($$delete from public.courses where id = 'e0000000-0000-0000-0000-000000000001'$$), 0, 'courses: anon cannot delete a course');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.courses where id = 'e0000000-0000-0000-0000-000000000007'$$), 1, 'courses: an admin can delete any course');
select pg_temp.as_pg();
select is((select count(*)::int from public.courses where id in ('e0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000008')), 3, 'courses: the denied deletes left the rows in place');
select is((select count(*)::int from public.courses where id in ('e0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000007')), 0, 'courses: the allowed deletes removed the rows');

-- ================================================================ enrollment_count trigger
select is((select enrollment_count from public.courses where id = 'e0000000-0000-0000-0000-000000000005'), 0, 'enrollment_count: starts at zero');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select lives_ok($$insert into public.enrollments (user_id, course_id) values ('cccccccc-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000005')$$, 'enrollment_count: a learner can enroll');
select pg_temp.as_pg();
select is((select enrollment_count from public.courses where id = 'e0000000-0000-0000-0000-000000000005'), 1, 'enrollment_count: enrolling increments the counter');
select is((select enrollment_count from public.courses where id = 'e0000000-0000-0000-0000-000000000001'), 2, 'enrollment_count: the counter reflects the fixture enrollments');
insert into public.enrollments (user_id, course_id) values ('cccccccc-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000005');
select is((select enrollment_count from public.courses where id = 'e0000000-0000-0000-0000-000000000005'), 2, 'enrollment_count: a second enrollment increments again');
delete from public.enrollments where user_id = 'cccccccc-0000-0000-0000-000000000001' and course_id = 'e0000000-0000-0000-0000-000000000005';
select is((select enrollment_count from public.courses where id = 'e0000000-0000-0000-0000-000000000005'), 1, 'enrollment_count: deleting an enrollment decrements the counter');
update public.courses set enrollment_count = 0 where id = 'e0000000-0000-0000-0000-000000000005';
delete from public.enrollments where user_id = 'cccccccc-0000-0000-0000-000000000002' and course_id = 'e0000000-0000-0000-0000-000000000005';
select is((select enrollment_count from public.courses where id = 'e0000000-0000-0000-0000-000000000005'), 0, 'enrollment_count: never goes below zero');

select * from finish();
rollback;
