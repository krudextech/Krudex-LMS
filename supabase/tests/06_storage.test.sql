-- pgTAP: 06_storage (docs/TRD.md section 5). Fixtures are created inside the transaction and rolled back; no seed data is used.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(65);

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

select set_config('storage.allow_delete_query', 'true', true); -- storage blocks raw deletes unless this is set; RLS still applies

-- ================================================================ buckets and path_uuid
select is((select string_agg(id || ':' || public::text, ',' order by id) from storage.buckets where id in ('avatars', 'covers', 'course-media', 'submissions')),
  'avatars:true,course-media:false,covers:true,submissions:false', 'buckets: avatars and covers are public, course-media and submissions are private');
select is(public.path_uuid('e0000000-0000-0000-0000-000000000001'), 'e0000000-0000-0000-0000-000000000001'::uuid, 'path_uuid: parses a uuid segment');
select is(public.path_uuid('E0000000-0000-0000-0000-00000000000A'), 'e0000000-0000-0000-0000-00000000000a'::uuid, 'path_uuid: accepts upper-case hex');
select is(public.path_uuid('not-a-uuid'), null, 'path_uuid: a non-uuid segment gives null instead of an error');
select is(public.path_uuid('e0000000-0000-0000-0000-000000000001/extra'), null, 'path_uuid: trailing characters give null');
select is(public.path_uuid(''), null, 'path_uuid: an empty segment gives null');
select is(public.path_uuid(null), null, 'path_uuid: null gives null');

-- ================================================================ avatars: {uid}/...
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('avatars', 'cccccccc-0000-0000-0000-000000000001/me.png')$$, 'avatars: a user can upload to their own folder');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('avatars', 'cccccccc-0000-0000-0000-000000000002/forged.png')$$, 'avatars: a user cannot upload into someone else''s folder');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('avatars', 'loose.png')$$, 'avatars: a file outside a user folder is refused');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('avatars', 'cccccccc-0000-0000-0000-000000000003/me.png')$$, 'avatars: a suspended user cannot upload');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('avatars', 'cccccccc-0000-0000-0000-000000000001/anon.png')$$, 'avatars: anon cannot upload');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('avatars', 'cccccccc-0000-0000-0000-000000000001/me2.png') returning id$$, 'avatars: the owner''s upload also works with RETURNING (what the Storage API issues)');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.affected($$update storage.objects set metadata = '{"x":1}' where bucket_id = 'avatars' and name = 'cccccccc-0000-0000-0000-000000000001/me.png'$$), 0, 'avatars: another user cannot replace the file');
select is(pg_temp.affected($$delete from storage.objects where bucket_id = 'avatars' and name = 'cccccccc-0000-0000-0000-000000000001/me.png'$$), 0, 'avatars: another user cannot delete the file');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update storage.objects set metadata = '{"x":1}' where bucket_id = 'avatars' and name = 'cccccccc-0000-0000-0000-000000000001/me.png'$$), 1, 'avatars: the owner can replace the file');
select is(pg_temp.affected($$delete from storage.objects where bucket_id = 'avatars' and name = 'cccccccc-0000-0000-0000-000000000001/me.png'$$), 1, 'avatars: the owner can delete the file');

-- ================================================================ covers: {course_id}/...
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('covers', 'e0000000-0000-0000-0000-000000000001/cover.png')$$, 'covers: a course owner can upload a cover');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('covers', 'e0000000-0000-0000-0000-000000000005/forged.png')$$, 'covers: an instructor cannot upload to another instructor''s course');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('covers', 'not-a-uuid/x.png')$$, 'covers: a non-uuid folder is refused by the policy, not by an error in it');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('covers', 'e0000000-0000-0000-0000-000000000001/learner.png')$$, 'covers: a learner cannot upload a cover');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('covers', 'e0000000-0000-0000-0000-000000000008/cover.png')$$, 'covers: a suspended owner cannot upload a cover');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('covers', 'e0000000-0000-0000-0000-000000000001/anon.png')$$, 'covers: anon cannot upload a cover');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('covers', 'e0000000-0000-0000-0000-000000000005/admin.png')$$, 'covers: an admin can upload a cover for any course');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('covers', 'e0000000-0000-0000-0000-000000000001/cover2.png') returning id$$, 'covers: the owner''s upload also works with RETURNING (what the Storage API issues)');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.affected($$update storage.objects set metadata = '{"x":1}' where bucket_id = 'covers' and name = 'e0000000-0000-0000-0000-000000000001/cover.png'$$), 0, 'covers: another instructor cannot replace the cover');
select is(pg_temp.affected($$delete from storage.objects where bucket_id = 'covers' and name = 'e0000000-0000-0000-0000-000000000001/cover.png'$$), 0, 'covers: another instructor cannot delete the cover');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update storage.objects set metadata = '{"x":1}' where bucket_id = 'covers' and name = 'e0000000-0000-0000-0000-000000000001/cover.png'$$), 1, 'covers: the owner can replace the cover');
select is(pg_temp.affected($$delete from storage.objects where bucket_id = 'covers' and name = 'e0000000-0000-0000-0000-000000000001/cover.png'$$), 1, 'covers: the owner can delete the cover');

-- ================================================================ course-media: {course_id}/{lesson_id}/...
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('course-media', 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001/pub-p1.mp4')$$, 'course-media: an owner can upload');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('course-media', 'e0000000-0000-0000-0000-000000000005/10000000-0000-0000-0000-00000000000c/forged.mp4')$$, 'course-media: an instructor cannot upload to another instructor''s course');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('course-media', 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000002/learner.mp4')$$, 'course-media: an enrolled learner cannot upload');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('course-media', 'e0000000-0000-0000-0000-000000000008/10000000-0000-0000-0000-000000000002/susp.mp4')$$, 'course-media: a suspended owner cannot upload');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('course-media', 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001/anon.mp4')$$, 'course-media: anon cannot upload');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('course-media', 'e0000000-0000-0000-0000-000000000005/10000000-0000-0000-0000-00000000000c/admin.mp4')$$, 'course-media: an admin can upload anywhere');
select pg_temp.as_pg();
insert into storage.objects (bucket_id, name) values
  ('course-media', 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000002/pub-p2.mp4'),
  ('course-media', 'e0000000-0000-0000-0000-000000000002/10000000-0000-0000-0000-000000000008/draft-dr.mp4'),
  ('course-media', 'e0000000-0000-0000-0000-000000000004/10000000-0000-0000-0000-000000000009/arch-ar.mp4'),
  ('course-media', 'e0000000-0000-0000-0000-000000000005/10000000-0000-0000-0000-00000000000c/oth-ot.mp4'),
  ('course-media', 'junk/also-junk/junk.mp4');
select pg_temp.as_anon();
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'course-media' and name like 'e0000000-%'$$), 'pub-p1.mp4', 'course-media: anon reads only preview lessons of published courses (and non-uuid paths cause no error)');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'course-media' and name like 'e0000000-%'$$), 'pub-p1.mp4', 'course-media: a learner who is not enrolled reads only the preview');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'course-media' and name like 'e0000000-%'$$), 'arch-ar.mp4,pub-p1.mp4,pub-p2.mp4', 'course-media: an enrolled learner reads their courses, archived included');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'course-media' and name like 'e0000000-%'$$), 'pub-p1.mp4,pub-p2.mp4', 'course-media: a suspended enrolled learner keeps read access');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'course-media' and name like 'e0000000-%'$$), 'arch-ar.mp4,draft-dr.mp4,pub-p1.mp4,pub-p2.mp4', 'course-media: an owner reads everything in their courses');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'course-media' and name like 'e0000000-%'$$), 'admin.mp4,oth-ot.mp4,pub-p1.mp4', 'course-media: another instructor reads their own course and previews only');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'course-media' and name like 'e0000000-%'$$), 'admin.mp4,arch-ar.mp4,draft-dr.mp4,oth-ot.mp4,pub-p1.mp4,pub-p2.mp4', 'course-media: an admin reads everything');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.affected($$delete from storage.objects where bucket_id = 'course-media' and name = 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001/pub-p1.mp4'$$), 0, 'course-media: another instructor cannot delete a file');
select is(pg_temp.affected($$update storage.objects set metadata = '{"x":1}' where bucket_id = 'course-media' and name = 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001/pub-p1.mp4'$$), 0, 'course-media: another instructor cannot replace a file');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$delete from storage.objects where bucket_id = 'course-media' and name = 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000002/pub-p2.mp4'$$), 0, 'course-media: an enrolled learner cannot delete a file');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update storage.objects set metadata = '{"x":1}' where bucket_id = 'course-media' and name = 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000002/pub-p2.mp4'$$), 1, 'course-media: the owner can replace a file');
select is(pg_temp.affected($$delete from storage.objects where bucket_id = 'course-media' and name = 'e0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000002/pub-p2.mp4'$$), 1, 'course-media: the owner can delete a file');

-- ================================================================ submissions: {course_id}/{uid}/...
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('submissions', 'e0000000-0000-0000-0000-000000000001/cccccccc-0000-0000-0000-000000000001/a.pdf')$$, 'submissions: an enrolled learner can upload their own file');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('submissions', 'e0000000-0000-0000-0000-000000000006/cccccccc-0000-0000-0000-000000000001/b.pdf')$$, 'submissions: ...in any course they are enrolled in');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('submissions', 'e0000000-0000-0000-0000-000000000001/cccccccc-0000-0000-0000-000000000002/forged.pdf')$$, 'submissions: cannot upload into another learner''s folder');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('submissions', 'e0000000-0000-0000-0000-000000000005/cccccccc-0000-0000-0000-000000000001/not-enrolled.pdf')$$, 'submissions: cannot upload for a course you are not enrolled in');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('submissions', 'e0000000-0000-0000-0000-000000000001/cccccccc-0000-0000-0000-000000000002/c.pdf')$$, 'submissions: a learner who is not enrolled cannot upload');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('submissions', 'e0000000-0000-0000-0000-000000000001/cccccccc-0000-0000-0000-000000000003/d.pdf')$$, 'submissions: a suspended learner cannot upload');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('submissions', 'e0000000-0000-0000-0000-000000000001/bbbbbbbb-0000-0000-0000-000000000001/teacher.pdf')$$, 'submissions: a course owner cannot upload into the learners'' bucket');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into storage.objects (bucket_id, name) values ('submissions', 'e0000000-0000-0000-0000-000000000001/cccccccc-0000-0000-0000-000000000001/anon.pdf')$$, 'submissions: anon cannot upload');
select pg_temp.as_pg();
insert into storage.objects (bucket_id, name) values ('submissions', 'e0000000-0000-0000-0000-000000000005/cccccccc-0000-0000-0000-000000000002/c.pdf');
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from storage.objects where bucket_id = 'submissions' and name like 'e0000000-%'$$), 0, 'submissions: anon reads nothing');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'submissions' and name like 'e0000000-%'$$), 'a.pdf,b.pdf', 'submissions: a learner reads only their own files');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'submissions' and name like 'e0000000-%'$$), 'c.pdf', 'submissions: another learner reads only their own files');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'submissions' and name like 'e0000000-%'$$), 'a.pdf,b.pdf', 'submissions: a course owner reads their learners'' files');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'submissions' and name like 'e0000000-%'$$), 'c.pdf', 'submissions: another instructor reads only their own course''s files');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.vals($$select split_part(name, '/', 3) from storage.objects where bucket_id = 'submissions' and name like 'e0000000-%'$$), 'a.pdf,b.pdf,c.pdf', 'submissions: an admin reads all files');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update storage.objects set metadata = '{"x":1}' where bucket_id = 'submissions' and name = 'e0000000-0000-0000-0000-000000000001/cccccccc-0000-0000-0000-000000000001/a.pdf'$$), 1, 'submissions: the uploader can replace their file');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.affected($$update storage.objects set metadata = '{"x":1}' where bucket_id = 'submissions' and name = 'e0000000-0000-0000-0000-000000000001/cccccccc-0000-0000-0000-000000000001/a.pdf'$$), 0, 'submissions: another learner cannot replace it');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update storage.objects set metadata = '{"x":1}' where bucket_id = 'submissions' and name = 'e0000000-0000-0000-0000-000000000001/cccccccc-0000-0000-0000-000000000001/a.pdf'$$), 0, 'submissions: the course owner cannot replace it');
select is(pg_temp.affected($$delete from storage.objects where bucket_id = 'submissions' and name = 'e0000000-0000-0000-0000-000000000001/cccccccc-0000-0000-0000-000000000001/a.pdf'$$), 0, 'submissions: the course owner cannot delete it either (no delete policy)');

select * from finish();
rollback;
