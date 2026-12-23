-- pgTAP: 09_student_features (docs/TRD.md section 5). Fixtures are created inside the transaction and rolled back; no seed data is used.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(177);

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
--   users   ADMIN | INS1 owns sf-pub, sf-draft, sf-done | INS2 owns sf-oth | INS3 suspended instructor, owns sf-susp
--           L1, L2 enrolled in sf-pub | NE not enrolled | SUS suspended, enrolled in sf-pub
--           L1 has also completed sf-done
--   lessons prev (preview) and gated in sf-pub | draftl in sf-draft | othl in sf-oth
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at) values
  ('aaaaaaaa-0f00-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@sf.test', '{"full_name":"SF Admin"}', now(), now(), now()),
  ('bbbbbbbb-0f00-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ins1@sf.test', '{"full_name":"SF Owner"}', now(), now(), now()),
  ('bbbbbbbb-0f00-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ins2@sf.test', '{"full_name":"SF Other Instructor"}', now(), now(), now()),
  ('bbbbbbbb-0f00-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ins3@sf.test', '{"full_name":"SF Suspended Instructor"}', now(), now(), now()),
  ('cccccccc-0f00-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'l1@sf.test', '{"full_name":"SF Learner One"}', now(), now(), now()),
  ('cccccccc-0f00-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'l2@sf.test', '{"full_name":"SF Learner Two"}', now(), now(), now()),
  ('cccccccc-0f00-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ne@sf.test', '{"full_name":"SF Not Enrolled"}', now(), now(), now()),
  ('cccccccc-0f00-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sus@sf.test', '{"full_name":"SF Suspended"}', now(), now(), now());
update public.profiles set role = 'admin' where id = 'aaaaaaaa-0f00-0000-0000-000000000001';
update public.profiles set role = 'instructor' where id in ('bbbbbbbb-0f00-0000-0000-000000000001', 'bbbbbbbb-0f00-0000-0000-000000000002', 'bbbbbbbb-0f00-0000-0000-000000000003');
update public.profile_private set suspended = true where user_id in ('bbbbbbbb-0f00-0000-0000-000000000003', 'cccccccc-0f00-0000-0000-000000000004');

insert into public.courses (id, instructor_id, slug, title, status, published_at) values
  ('e0000000-0f00-0000-0000-000000000001', 'bbbbbbbb-0f00-0000-0000-000000000001', 'sf-pub', 'SF Published', 'published', now()),
  ('e0000000-0f00-0000-0000-000000000002', 'bbbbbbbb-0f00-0000-0000-000000000001', 'sf-draft', 'SF Draft', 'draft', null),
  ('e0000000-0f00-0000-0000-000000000003', 'bbbbbbbb-0f00-0000-0000-000000000002', 'sf-oth', 'SF Other', 'published', now()),
  ('e0000000-0f00-0000-0000-000000000004', 'bbbbbbbb-0f00-0000-0000-000000000001', 'sf-done', 'SF Done', 'published', now()),
  ('e0000000-0f00-0000-0000-000000000005', 'bbbbbbbb-0f00-0000-0000-000000000003', 'sf-susp', 'SF Suspended Owner', 'published', now());
insert into public.modules (id, course_id, title, position) values
  ('f0000000-0f00-0000-0000-000000000001', 'e0000000-0f00-0000-0000-000000000001', 'm', 0),
  ('f0000000-0f00-0000-0000-000000000002', 'e0000000-0f00-0000-0000-000000000002', 'm', 0),
  ('f0000000-0f00-0000-0000-000000000003', 'e0000000-0f00-0000-0000-000000000003', 'm', 0);
insert into public.lessons (id, module_id, title, kind, position, is_preview) values
  ('10000000-0f00-0000-0000-000000000001', 'f0000000-0f00-0000-0000-000000000001', 'prev', 'article', 0, true),
  ('10000000-0f00-0000-0000-000000000002', 'f0000000-0f00-0000-0000-000000000001', 'gated', 'article', 1, false),
  ('10000000-0f00-0000-0000-000000000003', 'f0000000-0f00-0000-0000-000000000002', 'draftl', 'article', 0, false),
  ('10000000-0f00-0000-0000-000000000004', 'f0000000-0f00-0000-0000-000000000003', 'othl', 'article', 0, false);
insert into public.enrollments (user_id, course_id) values
  ('cccccccc-0f00-0000-0000-000000000001', 'e0000000-0f00-0000-0000-000000000001'), ('cccccccc-0f00-0000-0000-000000000002', 'e0000000-0f00-0000-0000-000000000001'), ('cccccccc-0f00-0000-0000-000000000004', 'e0000000-0f00-0000-0000-000000000001'), ('cccccccc-0f00-0000-0000-000000000001', 'e0000000-0f00-0000-0000-000000000004');
update public.enrollments set completed_at = now() where user_id = 'cccccccc-0f00-0000-0000-000000000001' and course_id = 'e0000000-0f00-0000-0000-000000000004';

-- ================================================================ planning columns
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select lives_ok($$update public.lessons set due_after_days = 1 where id = '10000000-0f00-0000-0000-000000000001'$$, 'due dates: 1 day is allowed');
select lives_ok($$update public.lessons set due_after_days = 365 where id = '10000000-0f00-0000-0000-000000000002'$$, 'due dates: 365 days is allowed');
select throws_ok($$update public.lessons set due_after_days = 0 where id = '10000000-0f00-0000-0000-000000000001'$$, '23514', null, 'due dates: 0 is rejected');
select throws_ok($$update public.lessons set due_after_days = 366 where id = '10000000-0f00-0000-0000-000000000001'$$, '23514', null, 'due dates: 366 is rejected');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.lessons set due_after_days = 300 where id = '10000000-0f00-0000-0000-000000000001'$$), 0, 'due dates: a learner cannot set them');
select is(pg_temp.affected($$update public.enrollments set target_date = '2027-03-01' where user_id = 'cccccccc-0f00-0000-0000-000000000001' and course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 1, 'target date: a learner sets their own');
select lives_ok($$update public.profile_private set study_days = '{1,3,7}' where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$, 'study days: ISO weekdays are allowed');
select throws_ok($$update public.profile_private set study_days = '{0}' where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$, '23514', null, 'study days: 0 is rejected');
select throws_ok($$update public.profile_private set study_days = '{1,8}' where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$, '23514', null, 'study days: 8 is rejected');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$update public.enrollments set target_date = '2027-04-01' where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'target date: not on someone else''s enrollment');
select is(pg_temp.affected($$update public.profile_private set study_days = '{2}' where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'study days: not on someone else''s account');

-- ================================================================ saved_courses
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select lives_ok($$insert into public.saved_courses (user_id, course_id) values ('cccccccc-0f00-0000-0000-000000000001', 'e0000000-0f00-0000-0000-000000000003')$$, 'saved: a learner saves a published course');
select pg_temp.rls_denied($$insert into public.saved_courses (user_id, course_id) values ('cccccccc-0f00-0000-0000-000000000001', 'e0000000-0f00-0000-0000-000000000002')$$, 'saved: not a course they cannot see');
select pg_temp.rls_denied($$insert into public.saved_courses (user_id, course_id) values ('cccccccc-0f00-0000-0000-000000000002', 'e0000000-0f00-0000-0000-000000000003')$$, 'saved: not for someone else');
select is(pg_temp.cnt($$select 1 from public.saved_courses where course_id = 'e0000000-0f00-0000-0000-000000000003'$$), 1, 'saved: a learner reads their own');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000003');
select lives_ok($$insert into public.saved_courses (user_id, course_id) values ('cccccccc-0f00-0000-0000-000000000003', 'e0000000-0f00-0000-0000-000000000001')$$, 'saved: enrollment is not needed');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select pg_temp.rls_denied($$insert into public.saved_courses (user_id, course_id) values ('cccccccc-0f00-0000-0000-000000000004', 'e0000000-0f00-0000-0000-000000000003')$$, 'saved: a suspended user cannot save');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.saved_courses (user_id, course_id) values ('cccccccc-0f00-0000-0000-000000000001', 'e0000000-0f00-0000-0000-000000000001')$$, 'saved: anon cannot save');
select is(pg_temp.cnt($$select 1 from public.saved_courses$$), 0, 'saved: anon reads nothing');
select is(pg_temp.affected($$delete from public.saved_courses$$), 0, 'saved: anon deletes nothing');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.saved_courses where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'saved: private from classmates');
select is(pg_temp.affected($$delete from public.saved_courses where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'saved: a classmate cannot delete');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.saved_courses where course_id = 'e0000000-0f00-0000-0000-000000000003'$$), 0, 'saved: private from the course owner');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.saved_courses where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'saved: private from admins');
select is(pg_temp.affected($$delete from public.saved_courses where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'saved: an admin cannot delete');
select pg_temp.as_pg();
insert into public.saved_courses (user_id, course_id) values ('cccccccc-0f00-0000-0000-000000000004', 'e0000000-0f00-0000-0000-000000000003');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select is(pg_temp.affected($$delete from public.saved_courses where user_id = 'cccccccc-0f00-0000-0000-000000000004'$$), 0, 'saved: a suspended user cannot unsave');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.saved_courses where user_id = 'cccccccc-0f00-0000-0000-000000000001' and course_id = 'e0000000-0f00-0000-0000-000000000003'$$), 1, 'saved: a learner unsaves their own');

-- ================================================================ bookmarks
select lives_ok($$insert into public.bookmarks (user_id, lesson_id) values ('cccccccc-0f00-0000-0000-000000000001', '10000000-0f00-0000-0000-000000000002')$$, 'bookmarks: an enrolled learner bookmarks a lesson');
select pg_temp.rls_denied($$insert into public.bookmarks (user_id, lesson_id) values ('cccccccc-0f00-0000-0000-000000000001', '10000000-0f00-0000-0000-000000000004')$$, 'bookmarks: needs access to the content');
select pg_temp.rls_denied($$insert into public.bookmarks (user_id, lesson_id) values ('cccccccc-0f00-0000-0000-000000000002', '10000000-0f00-0000-0000-000000000002')$$, 'bookmarks: not for someone else');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.bookmarks (user_id, lesson_id) values ('cccccccc-0f00-0000-0000-000000000003', '10000000-0f00-0000-0000-000000000002')$$, 'bookmarks: not a gated lesson without enrollment');
select lives_ok($$insert into public.bookmarks (user_id, lesson_id) values ('cccccccc-0f00-0000-0000-000000000003', '10000000-0f00-0000-0000-000000000001')$$, 'bookmarks: a preview lesson is allowed');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select pg_temp.rls_denied($$insert into public.bookmarks (user_id, lesson_id) values ('cccccccc-0f00-0000-0000-000000000004', '10000000-0f00-0000-0000-000000000002')$$, 'bookmarks: a suspended learner cannot bookmark');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.bookmarks (user_id, lesson_id) values ('cccccccc-0f00-0000-0000-000000000001', '10000000-0f00-0000-0000-000000000001')$$, 'bookmarks: anon cannot bookmark');
select is(pg_temp.cnt($$select 1 from public.bookmarks$$), 0, 'bookmarks: anon reads nothing');
select is(pg_temp.affected($$delete from public.bookmarks$$), 0, 'bookmarks: anon deletes nothing');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.bookmarks where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'bookmarks: private from classmates');
select is(pg_temp.affected($$delete from public.bookmarks where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'bookmarks: a classmate cannot delete');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.bookmarks where lesson_id = '10000000-0f00-0000-0000-000000000002'$$), 0, 'bookmarks: private from the course owner');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.bookmarks where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'bookmarks: private from admins');
select pg_temp.as_pg();
insert into public.bookmarks (user_id, lesson_id) values ('cccccccc-0f00-0000-0000-000000000004', '10000000-0f00-0000-0000-000000000002');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select is(pg_temp.affected($$delete from public.bookmarks where user_id = 'cccccccc-0f00-0000-0000-000000000004'$$), 0, 'bookmarks: a suspended user cannot remove one');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.bookmarks where lesson_id = '10000000-0f00-0000-0000-000000000002'$$), 1, 'bookmarks: a learner reads their own');
select is(pg_temp.affected($$delete from public.bookmarks where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 1, 'bookmarks: a learner removes their own');

-- ================================================================ questions: insert
select lives_ok($$insert into public.questions (id, lesson_id, course_id, user_id, author_name, title, resolved, reply_count) values ('40000000-0f00-0000-0000-000000000001', '10000000-0f00-0000-0000-000000000002', 'e0000000-0f00-0000-0000-000000000003', 'cccccccc-0f00-0000-0000-000000000001', 'Fake Name', 'First question', true, 99)$$, 'questions: an enrolled learner asks');
select pg_temp.rls_denied($$insert into public.questions (lesson_id, user_id, title) values ('10000000-0f00-0000-0000-000000000002', 'cccccccc-0f00-0000-0000-000000000002', 'Posing as L2')$$, 'questions: cannot post as someone else');
select pg_temp.rls_denied($$insert into public.questions (lesson_id, user_id, title) values ('10000000-0f00-0000-0000-000000000004', 'cccccccc-0f00-0000-0000-000000000001', 'Wrong course')$$, 'questions: not in a course you are not enrolled in');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.questions (lesson_id, user_id, title) values ('10000000-0f00-0000-0000-000000000002', 'cccccccc-0f00-0000-0000-000000000003', 'Not enrolled')$$, 'questions: a learner who is not enrolled cannot ask');
select pg_temp.rls_denied($$insert into public.questions (lesson_id, user_id, title) values ('10000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000003', 'Preview only')$$, 'questions: a free preview is not enough');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select pg_temp.rls_denied($$insert into public.questions (lesson_id, user_id, title) values ('10000000-0f00-0000-0000-000000000002', 'cccccccc-0f00-0000-0000-000000000004', 'Suspended')$$, 'questions: a suspended learner cannot ask');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.questions (lesson_id, user_id, title) values ('10000000-0f00-0000-0000-000000000002', 'bbbbbbbb-0f00-0000-0000-000000000002', 'Outsider')$$, 'questions: another instructor cannot ask');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.questions (lesson_id, user_id, title) values ('10000000-0f00-0000-0000-000000000002', 'cccccccc-0f00-0000-0000-000000000001', 'Anonymous')$$, 'questions: anon cannot ask');
select pg_temp.as_pg();
select ok((select author_name = 'SF Learner One' and course_id = 'e0000000-0f00-0000-0000-000000000001' and not resolved and reply_count = 0 from public.questions where id = '40000000-0f00-0000-0000-000000000001'),
  'questions: author_name, course_id, resolved and reply_count come from the server');
select is((select count(*)::int from public.notifications where user_id = 'bbbbbbbb-0f00-0000-0000-000000000001' and kind = 'question_asked' and title = 'SF Learner One asked a question' and body = 'First question'), 1, 'questions: the course owner is notified');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select lives_ok($$insert into public.questions (id, lesson_id, user_id, title) values ('40000000-0f00-0000-0000-000000000002', '10000000-0f00-0000-0000-000000000001', 'bbbbbbbb-0f00-0000-0000-000000000001', 'Owner prompt')$$, 'questions: the owner can post in their course');
select pg_temp.as_pg();
select is((select count(*)::int from public.notifications where user_id = 'bbbbbbbb-0f00-0000-0000-000000000001' and kind = 'question_asked'), 1, 'questions: no notification for your own question');

-- ================================================================ questions: read
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.questions where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 2, 'questions: a classmate reads them');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select is(pg_temp.cnt($$select 1 from public.questions where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 2, 'questions: a suspended enrolled learner can still read');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.questions where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 2, 'questions: the owner reads them');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.questions where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 2, 'questions: an admin reads them');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000003');
select is(pg_temp.cnt($$select 1 from public.questions where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 0, 'questions: hidden without enrollment');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.questions where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 0, 'questions: hidden from another instructor');
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.questions$$), 0, 'questions: anon reads nothing');

-- ================================================================ replies
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select lives_ok($$insert into public.replies (id, question_id, user_id, author_name, by_instructor, body) values ('50000000-0f00-0000-0000-000000000001', '40000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000002', 'Fake Teacher', true, 'from classmate')$$, 'replies: a classmate replies');
select pg_temp.rls_denied($$insert into public.replies (question_id, user_id, body) values ('40000000-0f00-0000-0000-000000000001', 'bbbbbbbb-0f00-0000-0000-000000000001', 'spoof')$$, 'replies: cannot post as someone else');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select lives_ok($$insert into public.replies (id, question_id, user_id, by_instructor, body) values ('50000000-0f00-0000-0000-000000000002', '40000000-0f00-0000-0000-000000000001', 'bbbbbbbb-0f00-0000-0000-000000000001', false, 'from owner')$$, 'replies: the owner replies');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select lives_ok($$insert into public.replies (id, question_id, user_id, body) values ('50000000-0f00-0000-0000-000000000003', '40000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000001', 'thanks')$$, 'replies: the asker replies');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select lives_ok($$insert into public.replies (id, question_id, user_id, by_instructor, body) values ('50000000-0f00-0000-0000-000000000004', '40000000-0f00-0000-0000-000000000001', 'aaaaaaaa-0f00-0000-0000-000000000001', true, 'from admin')$$, 'replies: an admin replies');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.replies (question_id, user_id, body) values ('40000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000003', 'x')$$, 'replies: needs enrollment');
select is(pg_temp.cnt($$select 1 from public.replies where question_id = '40000000-0f00-0000-0000-000000000001'$$), 0, 'replies: hidden without enrollment');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select pg_temp.rls_denied($$insert into public.replies (question_id, user_id, body) values ('40000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000004', 'x')$$, 'replies: a suspended learner cannot reply');
select is(pg_temp.cnt($$select 1 from public.replies where question_id = '40000000-0f00-0000-0000-000000000001'$$), 4, 'replies: but can read');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.replies (question_id, user_id, body) values ('40000000-0f00-0000-0000-000000000001', 'bbbbbbbb-0f00-0000-0000-000000000002', 'x')$$, 'replies: another instructor cannot reply');
select is(pg_temp.cnt($$select 1 from public.replies where question_id = '40000000-0f00-0000-0000-000000000001'$$), 0, 'replies: hidden from another instructor');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.replies (question_id, user_id, body) values ('40000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000001', 'x')$$, 'replies: anon cannot reply');
select is(pg_temp.cnt($$select 1 from public.replies$$), 0, 'replies: anon reads nothing');
select pg_temp.as_pg();
select ok((select author_name = 'SF Learner Two' and not by_instructor from public.replies where id = '50000000-0f00-0000-0000-000000000001'), 'replies: a learner cannot fake name or instructor badge');
select ok((select author_name = 'SF Owner' and by_instructor from public.replies where id = '50000000-0f00-0000-0000-000000000002'), 'replies: the owner is flagged as instructor by the server');
select ok((select not by_instructor from public.replies where id = '50000000-0f00-0000-0000-000000000004'), 'replies: an admin is not flagged as instructor');
select is((select reply_count from public.questions where id = '40000000-0f00-0000-0000-000000000001'), 4, 'replies: reply_count goes up');
select is((select count(*)::int from public.notifications where user_id = 'cccccccc-0f00-0000-0000-000000000001' and kind = 'question_answered'), 3, 'replies: the asker is notified of others'' replies, not their own');
select is((select count(*)::int from public.notifications where user_id = 'cccccccc-0f00-0000-0000-000000000001' and kind = 'question_answered' and link = '/learn/sf-pub/10000000-0f00-0000-0000-000000000002?panel=questions'), 3, 'replies: the notification links to the lesson panel');

select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$update public.replies set body = 'edited', by_instructor = true where id = '50000000-0f00-0000-0000-000000000001'$$), 0, 'replies: cannot be edited, even by the author');

-- ================================================================ questions: update (resolved only)
select is(pg_temp.affected($$update public.questions set resolved = true where id = '40000000-0f00-0000-0000-000000000001'$$), 0, 'questions: a classmate cannot resolve');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$update public.questions set resolved = true where id = '40000000-0f00-0000-0000-000000000001'$$), 0, 'questions: another instructor cannot resolve');
select pg_temp.as_anon();
select is(pg_temp.affected($$update public.questions set resolved = true where id = '40000000-0f00-0000-0000-000000000001'$$), 0, 'questions: anon cannot resolve');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.questions set resolved = true, title = 'Changed title', body = 'changed', author_name = 'Fake', user_id = 'cccccccc-0f00-0000-0000-000000000002', course_id = 'e0000000-0f00-0000-0000-000000000003', lesson_id = '10000000-0f00-0000-0000-000000000004', reply_count = 50, created_at = '2000-01-01' where id = '40000000-0f00-0000-0000-000000000001'$$), 1, 'questions: the asker can resolve');
select pg_temp.as_pg();
select ok((select resolved and title = 'First question' and body = '' and author_name = 'SF Learner One' and user_id = 'cccccccc-0f00-0000-0000-000000000001' and course_id = 'e0000000-0f00-0000-0000-000000000001' and lesson_id = '10000000-0f00-0000-0000-000000000002' and reply_count = 4 and created_at > '2001-01-01' from public.questions where id = '40000000-0f00-0000-0000-000000000001'),
  'questions: nothing but resolved changes by update');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.questions set resolved = false where id = '40000000-0f00-0000-0000-000000000001'$$), 1, 'questions: the owner can change resolved');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.questions set resolved = true where id = '40000000-0f00-0000-0000-000000000001'$$), 1, 'questions: an admin can change resolved');

-- ================================================================ replies and questions: delete
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$delete from public.replies where id = '50000000-0f00-0000-0000-000000000002'$$), 0, 'replies: a classmate cannot delete another''s reply');
select is(pg_temp.affected($$delete from public.questions where id = '40000000-0f00-0000-0000-000000000001'$$), 0, 'questions: a classmate cannot delete');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$delete from public.replies where question_id = '40000000-0f00-0000-0000-000000000001'$$), 0, 'replies: another instructor cannot delete');
select is(pg_temp.affected($$delete from public.questions where id = '40000000-0f00-0000-0000-000000000001'$$), 0, 'questions: another instructor cannot delete');
select pg_temp.as_anon();
select is(pg_temp.affected($$delete from public.replies$$), 0, 'replies: anon cannot delete');
select is(pg_temp.affected($$delete from public.questions$$), 0, 'questions: anon cannot delete');
select pg_temp.as_pg();
update public.profile_private set suspended = true where user_id = 'cccccccc-0f00-0000-0000-000000000002';
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$delete from public.replies where id = '50000000-0f00-0000-0000-000000000001'$$), 0, 'replies: a suspended author cannot delete');
select pg_temp.as_pg();
update public.profile_private set suspended = false where user_id = 'cccccccc-0f00-0000-0000-000000000002';
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$delete from public.replies where id = '50000000-0f00-0000-0000-000000000001'$$), 1, 'replies: the author deletes their own');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.replies where id = '50000000-0f00-0000-0000-000000000003'$$), 1, 'replies: the course owner deletes any');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.replies where id = '50000000-0f00-0000-0000-000000000004'$$), 1, 'replies: an admin deletes any');
select pg_temp.as_pg();
select is((select reply_count from public.questions where id = '40000000-0f00-0000-0000-000000000001'), 1, 'replies: reply_count goes down');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.questions where id = '40000000-0f00-0000-0000-000000000001'$$), 1, 'questions: the asker deletes their own');
select pg_temp.as_pg();
select is((select count(*)::int from public.replies where question_id = '40000000-0f00-0000-0000-000000000001'), 0, 'questions: replies go with the question');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.questions where id = '40000000-0f00-0000-0000-000000000002'$$), 1, 'questions: the owner deletes in their course');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select lives_ok($$insert into public.questions (id, lesson_id, user_id, title) values ('40000000-0f00-0000-0000-000000000003', '10000000-0f00-0000-0000-000000000002', 'cccccccc-0f00-0000-0000-000000000002', 'Third question')$$, 'questions: another learner asks');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.questions where id = '40000000-0f00-0000-0000-000000000003'$$), 1, 'questions: an admin deletes any');

-- ================================================================ announcements
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select lives_ok($$insert into public.announcements (id, course_id, title, body) values ('60000000-0f00-0000-0000-000000000001', 'e0000000-0f00-0000-0000-000000000001', 'Week one', 'Welcome')$$, 'announcements: the owner posts');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select lives_ok($$insert into public.announcements (id, course_id, title, body) values ('60000000-0f00-0000-0000-000000000002', 'e0000000-0f00-0000-0000-000000000001', 'Week two', 'Keep going')$$, 'announcements: an admin posts');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.announcements (course_id, title, body) values ('e0000000-0f00-0000-0000-000000000001', 'Spam', 'x')$$, 'announcements: another instructor cannot post');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.announcements (course_id, title, body) values ('e0000000-0f00-0000-0000-000000000001', 'Spam', 'x')$$, 'announcements: an enrolled learner cannot post');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.announcements (course_id, title, body) values ('e0000000-0f00-0000-0000-000000000001', 'Spam', 'x')$$, 'announcements: an outsider cannot post');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.announcements (course_id, title, body) values ('e0000000-0f00-0000-0000-000000000005', 'Spam', 'x')$$, 'announcements: a suspended owner cannot post');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.announcements (course_id, title, body) values ('e0000000-0f00-0000-0000-000000000001', 'Spam', 'x')$$, 'announcements: anon cannot post');
select is(pg_temp.cnt($$select 1 from public.announcements$$), 0, 'announcements: anon reads nothing');
select pg_temp.as_pg();
select is((select count(*)::int from public.notifications where kind = 'announcement' and link = '/my-learning/sf-pub' and user_id in ('cccccccc-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000002', 'cccccccc-0f00-0000-0000-000000000004')), 6, 'announcements: every enrolled learner is notified of each one');
select is((select count(*)::int from public.notifications where kind = 'announcement' and link = '/my-learning/sf-pub' and user_id not in ('cccccccc-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000002', 'cccccccc-0f00-0000-0000-000000000004')), 0, 'announcements: nobody else is notified');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.announcements where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 2, 'announcements: an enrolled learner reads them');
select is(pg_temp.affected($$delete from public.announcements where id = '60000000-0f00-0000-0000-000000000001'$$), 0, 'announcements: a learner cannot delete');
select is(pg_temp.affected($$update public.announcements set body = 'hack' where id = '60000000-0f00-0000-0000-000000000001'$$), 0, 'announcements: cannot be edited by a learner');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select is(pg_temp.cnt($$select 1 from public.announcements where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 2, 'announcements: a suspended enrolled learner can read');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000003');
select is(pg_temp.cnt($$select 1 from public.announcements where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 0, 'announcements: hidden without enrollment');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.announcements where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 0, 'announcements: hidden from another instructor');
select is(pg_temp.affected($$delete from public.announcements where id = '60000000-0f00-0000-0000-000000000001'$$), 0, 'announcements: another instructor cannot delete');
select pg_temp.as_anon();
select is(pg_temp.affected($$delete from public.announcements$$), 0, 'announcements: anon cannot delete');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.announcements where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 2, 'announcements: the owner reads them');
select is(pg_temp.affected($$delete from public.announcements where id = '60000000-0f00-0000-0000-000000000001'$$), 1, 'announcements: the owner deletes');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.announcements where id = '60000000-0f00-0000-0000-000000000002'$$), 1, 'announcements: an admin deletes');

-- ================================================================ reviews
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select lives_ok($$insert into public.reviews (course_id, user_id, author_name, rating, body) values ('e0000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000001', 'Fake Name', 5, 'great')$$, 'reviews: an enrolled learner reviews');
select throws_ok($$insert into public.reviews (course_id, user_id, rating) values ('e0000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000001', 4)$$, '23505', null, 'reviews: one per learner per course');
select throws_ok($$update public.reviews set rating = 0 where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$, '23514', null, 'reviews: rating below 1 is rejected');
select throws_ok($$update public.reviews set rating = 6 where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$, '23514', null, 'reviews: rating above 5 is rejected');
select pg_temp.rls_denied($$insert into public.reviews (course_id, user_id, rating) values ('e0000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000002', 1)$$, 'reviews: not in someone else''s name');
select pg_temp.rls_denied($$insert into public.reviews (course_id, user_id, rating) values ('e0000000-0f00-0000-0000-000000000003', 'cccccccc-0f00-0000-0000-000000000001', 1)$$, 'reviews: not for a course you are not enrolled in');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.reviews (course_id, user_id, rating) values ('e0000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000003', 1)$$, 'reviews: a learner who is not enrolled cannot review');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select pg_temp.rls_denied($$insert into public.reviews (course_id, user_id, rating) values ('e0000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000004', 1)$$, 'reviews: a suspended learner cannot review');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.reviews (course_id, user_id, rating) values ('e0000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000002', 1)$$, 'reviews: anon cannot review');
select pg_temp.as_pg();
insert into public.enrollments (user_id, course_id) values ('bbbbbbbb-0f00-0000-0000-000000000001', 'e0000000-0f00-0000-0000-000000000001');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into public.reviews (course_id, user_id, rating) values ('e0000000-0f00-0000-0000-000000000001', 'bbbbbbbb-0f00-0000-0000-000000000001', 5)$$, 'reviews: the owner cannot review their course even if enrolled');
select pg_temp.as_pg();
select is((select author_name from public.reviews where course_id = 'e0000000-0f00-0000-0000-000000000001' and user_id = 'cccccccc-0f00-0000-0000-000000000001'), 'SF Learner One', 'reviews: author_name comes from the server');
select ok((select rating_avg = 5 and rating_count = 1 from public.courses where id = 'e0000000-0f00-0000-0000-000000000001'), 'reviews: rating after the first insert');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select lives_ok($$insert into public.reviews (course_id, user_id, rating) values ('e0000000-0f00-0000-0000-000000000001', 'cccccccc-0f00-0000-0000-000000000002', 2)$$, 'reviews: a second learner reviews');
select pg_temp.as_pg();
select ok((select rating_avg = 3.5 and rating_count = 2 from public.courses where id = 'e0000000-0f00-0000-0000-000000000001'), 'reviews: average of two');
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.reviews where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 2, 'reviews: anon reads reviews of a published course');
select is((select rating_count from public.course_cards where id = 'e0000000-0f00-0000-0000-000000000001'), 2, 'reviews: the catalog card shows the rating');
select is(pg_temp.affected($$update public.reviews set rating = 1$$), 0, 'reviews: anon cannot update');
select is(pg_temp.affected($$delete from public.reviews$$), 0, 'reviews: anon cannot delete');
select pg_temp.as_pg();
update public.courses set status = 'draft' where id = 'e0000000-0f00-0000-0000-000000000001';
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.reviews where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 0, 'reviews: hidden from anon when the course is not published');
select pg_temp.as_pg();
update public.courses set status = 'published' where id = 'e0000000-0f00-0000-0000-000000000001';
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$update public.reviews set rating = 1 where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'reviews: cannot update another''s review');
select is(pg_temp.affected($$delete from public.reviews where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'reviews: cannot delete another''s review');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.reviews set rating = 5 where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 0, 'reviews: the course owner cannot update them');
select is(pg_temp.affected($$delete from public.reviews where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 0, 'reviews: the course owner cannot delete them');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$delete from public.reviews where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 0, 'reviews: another instructor cannot delete them');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$update public.reviews set rating = 5 where user_id = 'cccccccc-0f00-0000-0000-000000000002'$$), 0, 'reviews: an admin cannot rewrite a rating');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$update public.reviews set rating = 4, author_name = 'Fake', user_id = 'cccccccc-0f00-0000-0000-000000000003', course_id = 'e0000000-0f00-0000-0000-000000000003' where user_id = 'cccccccc-0f00-0000-0000-000000000002'$$), 1, 'reviews: a learner updates their own');
select pg_temp.as_pg();
select is((select author_name from public.reviews where course_id = 'e0000000-0f00-0000-0000-000000000001' and user_id = 'cccccccc-0f00-0000-0000-000000000002' and rating = 4), 'SF Learner Two', 'reviews: author, course and name are pinned on update');
select ok((select rating_avg = 4.5 and rating_count = 2 from public.courses where id = 'e0000000-0f00-0000-0000-000000000001'), 'reviews: rating after update');
delete from public.enrollments where user_id = 'cccccccc-0f00-0000-0000-000000000002' and course_id = 'e0000000-0f00-0000-0000-000000000001';
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$update public.reviews set rating = 1 where user_id = 'cccccccc-0f00-0000-0000-000000000002'$$), 0, 'reviews: someone who left the course cannot change their review');
select pg_temp.as_pg();
insert into public.enrollments (user_id, course_id) values ('cccccccc-0f00-0000-0000-000000000002', 'e0000000-0f00-0000-0000-000000000001');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select lives_ok($$update public.courses set rating_avg = 5, rating_count = 999 where id = 'e0000000-0f00-0000-0000-000000000001'$$, 'reviews: an instructor can still update their course');
select lives_ok($$insert into public.courses (instructor_id, slug, title, rating_avg, rating_count) values ('bbbbbbbb-0f00-0000-0000-000000000001', 'sf-fake-rating', 'SF Fake Rating', 5, 999)$$, 'reviews: an instructor creates a course sending a rating');
select pg_temp.as_pg();
select ok((select rating_avg = 4.5 and rating_count = 2 from public.courses where id = 'e0000000-0f00-0000-0000-000000000001'), 'reviews: an instructor cannot set their rating by update');
select ok((select rating_avg is null and rating_count = 0 from public.courses where slug = 'sf-fake-rating'), 'reviews: nor on insert');
update public.profile_private set suspended = true where user_id = 'cccccccc-0f00-0000-0000-000000000002';
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$update public.reviews set rating = 1 where user_id = 'cccccccc-0f00-0000-0000-000000000002'$$), 0, 'reviews: a suspended author cannot update');
select is(pg_temp.affected($$delete from public.reviews where user_id = 'cccccccc-0f00-0000-0000-000000000002'$$), 0, 'reviews: a suspended author cannot delete');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.reviews where course_id = 'e0000000-0f00-0000-0000-000000000001' and user_id = 'cccccccc-0f00-0000-0000-000000000002'$$), 1, 'reviews: an admin deletes any');
select pg_temp.as_pg();
select ok((select rating_avg = 5 and rating_count = 1 from public.courses where id = 'e0000000-0f00-0000-0000-000000000001'), 'reviews: rating after a delete');
update public.profile_private set suspended = false where user_id = 'cccccccc-0f00-0000-0000-000000000002';
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.reviews where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 1, 'reviews: a learner deletes their own');
select pg_temp.as_pg();
select ok((select rating_avg is null and rating_count = 0 from public.courses where id = 'e0000000-0f00-0000-0000-000000000001'), 'reviews: null and 0 after the last delete');

-- ================================================================ leaving a course
insert into public.lesson_progress (user_id, lesson_id, status) values ('cccccccc-0f00-0000-0000-000000000001', '10000000-0f00-0000-0000-000000000002', 'in_progress');
select pg_temp.as_anon();
select is(pg_temp.affected($$delete from public.enrollments$$), 0, 'leave: anon removes nothing');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000002');
select is(pg_temp.affected($$delete from public.enrollments where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'leave: a classmate cannot remove someone');
select pg_temp.as_user('bbbbbbbb-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.enrollments where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'leave: the course owner cannot remove a learner');
select pg_temp.as_user('aaaaaaaa-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.enrollments where user_id = 'cccccccc-0f00-0000-0000-000000000001'$$), 0, 'leave: only the learner can leave, not an admin');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000004');
select is(pg_temp.affected($$delete from public.enrollments where user_id = 'cccccccc-0f00-0000-0000-000000000004'$$), 0, 'leave: a suspended learner cannot leave');
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.enrollments where user_id = 'cccccccc-0f00-0000-0000-000000000001' and course_id = 'e0000000-0f00-0000-0000-000000000004'$$), 0, 'leave: a completed course cannot be left');
select is(pg_temp.affected($$update public.enrollments set completed_at = null where user_id = 'cccccccc-0f00-0000-0000-000000000001' and course_id = 'e0000000-0f00-0000-0000-000000000004'$$), 1, 'leave: an attempt to clear completion runs');
select is(pg_temp.affected($$delete from public.enrollments where user_id = 'cccccccc-0f00-0000-0000-000000000001' and course_id = 'e0000000-0f00-0000-0000-000000000004'$$), 0, 'leave: completion cannot be cleared to get around it');
select pg_temp.as_pg();
create temp table sf_before as select enrollment_count from public.courses where id = 'e0000000-0f00-0000-0000-000000000001';
grant select on sf_before to authenticated;
select pg_temp.as_user('cccccccc-0f00-0000-0000-000000000001');
select is(pg_temp.affected($$delete from public.enrollments where user_id = 'cccccccc-0f00-0000-0000-000000000001' and course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 1, 'leave: a learner leaves an unfinished course');
select is(pg_temp.cnt($$select 1 from public.lesson_progress where user_id = 'cccccccc-0f00-0000-0000-000000000001' and lesson_id = '10000000-0f00-0000-0000-000000000002'$$), 1, 'leave: progress is kept');
select is(pg_temp.cnt($$select 1 from public.announcements where course_id = 'e0000000-0f00-0000-0000-000000000001'$$), 0, 'leave: course-only content is closed again');
select pg_temp.as_pg();
select is((select enrollment_count from public.courses where id = 'e0000000-0f00-0000-0000-000000000001'), (select enrollment_count - 1 from sf_before), 'leave: enrollment_count goes down');

select * from finish();
rollback;
