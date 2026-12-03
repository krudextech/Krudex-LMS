-- pgTAP: 01_profiles (docs/TRD.md section 5). Fixtures are created inside the transaction and rolled back; no seed data is used.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(80);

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

-- ================================================================ handle_new_user
select is((select full_name from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'), 'PT Learner One', 'handle_new_user: profile takes full_name from signup metadata');
select is((select role::text from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'), 'learner', 'handle_new_user: new profiles are learners');
select is((select suspended from public.profile_private where user_id = 'cccccccc-0000-0000-0000-000000000001'), false, 'handle_new_user: profile_private row is created, not suspended');
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
  values ('dddddddd-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'no.name@pt.test', '{}', now(), now(), now());
select is((select full_name from public.profiles where id = 'dddddddd-0000-0000-0000-000000000001'), 'no.name', 'handle_new_user: falls back to the email local part when no name is given');

-- ================================================================ profiles: read
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.profiles where id in ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001')$$), 2, 'profiles: anon can read instructor and admin profiles');
select is(pg_temp.cnt($$select 1 from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'profiles: anon cannot read a learner profile');
select is(pg_temp.affected($$update public.profiles set full_name = 'Hacked' where id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'profiles: anon update affects no rows');
select pg_temp.as_pg();
select is((select full_name from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'), 'PT Learner One', 'profiles: anon update left the row unchanged');

-- ================================================================ profiles: who can see a learner
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'profiles: a learner cannot read another learner');
select is(pg_temp.cnt($$select 1 from public.profiles where id = 'cccccccc-0000-0000-0000-000000000002'$$), 1, 'profiles: a learner can read their own profile');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'$$), 1, 'profiles: an instructor can read a learner enrolled in their course');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'profiles: an instructor cannot read a learner who is not in their courses');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'$$), 1, 'profiles: an admin can read any learner');
select pg_temp.as_pg();

-- ================================================================ profiles: self update and the role guard
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.profiles set full_name = 'PT Learner Uno' where id = 'cccccccc-0000-0000-0000-000000000001'$$), 1, 'profiles: a learner can update their own profile');
select is(pg_temp.affected($$update public.profiles set full_name = 'Hacked' where id = 'cccccccc-0000-0000-0000-000000000002'$$), 0, 'profiles: a learner cannot update someone else''s profile');
select throws_ok($$update public.profiles set role = 'instructor' where id = 'cccccccc-0000-0000-0000-000000000001'$$, '42501', 'Only an admin can change roles', 'profiles: a learner cannot promote themselves');
select throws_ok($$update public.profiles set role = 'admin' where id = 'cccccccc-0000-0000-0000-000000000001'$$, '42501', 'Only an admin can change roles', 'profiles: a learner cannot make themselves admin');
select pg_temp.as_pg();
select is((select full_name from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'), 'PT Learner Uno', 'profiles: the self update was saved');
select is((select full_name from public.profiles where id = 'cccccccc-0000-0000-0000-000000000002'), 'PT Learner Two', 'profiles: the cross-user update left the row unchanged');

select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select throws_ok($$update public.profiles set role = 'admin' where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$, '42501', 'Only an admin can change roles', 'profiles: an instructor cannot make themselves admin');
select is(pg_temp.affected($$update public.profiles set full_name = 'Hacked' where id = 'cccccccc-0000-0000-0000-000000000001'$$), 0, 'profiles: an instructor cannot edit a learner''s profile');
select is(pg_temp.affected($$update public.profiles set bio = 'Teaching SQL' where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$), 1, 'profiles: an instructor can edit their own profile');

-- Suspended users must not write (docs/TRD.md 5.2: "All write policies also require is_active()").
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select is(pg_temp.affected($$update public.profiles set bio = 'still writing' where id = 'cccccccc-0000-0000-0000-000000000003'$$), 0, 'profiles: a suspended user cannot update their own profile');

select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.profiles set full_name = 'PT Learner Dos' where id = 'cccccccc-0000-0000-0000-000000000002'$$), 1, 'profiles: an admin can update any profile');
select lives_ok($$update public.profiles set role = 'instructor' where id = 'cccccccc-0000-0000-0000-000000000002'$$, 'profiles: an admin can change another user''s role');
select throws_ok($$update public.profiles set role = 'learner' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, '42501', 'You cannot remove your own admin role', 'profiles: an admin cannot demote themselves');
select pg_temp.as_pg();
select is((select role::text from public.profiles where id = 'cccccccc-0000-0000-0000-000000000002'), 'instructor', 'profiles: the admin role change was saved');
select is((select role::text from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'admin', 'profiles: the self-demotion left the admin role in place');
select is((select count(*)::int from public.audit_log where action = 'role_changed' and target_id = 'cccccccc-0000-0000-0000-000000000002' and actor_id = 'aaaaaaaa-0000-0000-0000-000000000001'
           and meta = '{"from":"learner","to":"instructor"}'), 1, 'audit: a role change writes one audit row with actor and from/to');
update public.profiles set role = 'learner' where id = 'cccccccc-0000-0000-0000-000000000002';

-- ================================================================ profile_private: read and update
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.profile_private$$), 0, 'profile_private: anon sees nothing');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.profile_private$$), 1, 'profile_private: a learner sees only their own row');
select is(pg_temp.cnt($$select 1 from public.profile_private where user_id = 'cccccccc-0000-0000-0000-000000000002'$$), 0, 'profile_private: a learner cannot read another user''s row');
select is(pg_temp.affected($$update public.profile_private set weekly_goal_min = 60 where user_id = 'cccccccc-0000-0000-0000-000000000001'$$), 1, 'profile_private: a learner can update their own row');
select is(pg_temp.affected($$update public.profile_private set weekly_goal_min = 60 where user_id = 'cccccccc-0000-0000-0000-000000000002'$$), 0, 'profile_private: a learner cannot update another user''s row');
select throws_ok($$update public.profile_private set suspended = true where user_id = 'cccccccc-0000-0000-0000-000000000001'$$, '42501', 'Only an admin can suspend accounts', 'profile_private: a learner cannot suspend themselves');
select is(pg_temp.affected($$update public.profile_private set suspended = true where user_id = 'cccccccc-0000-0000-0000-000000000002'$$), 0, 'profile_private: a learner cannot suspend someone else');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.profile_private$$), 1, 'profile_private: an instructor sees only their own row');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.profile_private where user_id in ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000003', 'cccccccc-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000003')$$), 7, 'profile_private: an admin sees every row');
select pg_temp.as_pg();
select is((select weekly_goal_min from public.profile_private where user_id = 'cccccccc-0000-0000-0000-000000000001'), 60, 'profile_private: the self update was saved');
select is((select weekly_goal_min from public.profile_private where user_id = 'cccccccc-0000-0000-0000-000000000002'), null, 'profile_private: the cross-user update left the row unchanged');

-- A suspended user cannot lift their own suspension, nor write to their private row.
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select is(pg_temp.affected($$update public.profile_private set suspended = false where user_id = 'cccccccc-0000-0000-0000-000000000003'$$), 0, 'profile_private: a suspended user cannot lift their own suspension (RLS: 0 rows)');
select is(pg_temp.affected($$update public.profile_private set weekly_goal_min = 30 where user_id = 'cccccccc-0000-0000-0000-000000000003'$$), 0, 'profile_private: a suspended user cannot update their own row');

-- Admin suspension flow
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select throws_ok($$update public.profile_private set suspended = true where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, '42501', 'You cannot suspend yourself', 'profile_private: an admin cannot suspend themselves');
select is(pg_temp.affected($$update public.profile_private set suspended = true where user_id = 'cccccccc-0000-0000-0000-000000000002'$$), 1, 'profile_private: an admin can suspend a user');
select pg_temp.as_pg();
select ok((select suspended and suspended_at is not null from public.profile_private where user_id = 'cccccccc-0000-0000-0000-000000000002'), 'profile_private: suspension stamps suspended_at');
select is((select count(*)::int from public.audit_log where action = 'suspended' and target_id = 'cccccccc-0000-0000-0000-000000000002' and actor_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1, 'audit: suspending writes an audit row');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.profile_private set suspended = false where user_id = 'cccccccc-0000-0000-0000-000000000002'$$), 1, 'profile_private: an admin can restore a user');
select pg_temp.as_pg();
select ok((select not suspended and suspended_at is null from public.profile_private where user_id = 'cccccccc-0000-0000-0000-000000000002'), 'profile_private: restoring clears suspended_at');
select is((select count(*)::int from public.audit_log where action = 'restored' and target_id = 'cccccccc-0000-0000-0000-000000000002' and actor_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1, 'audit: restoring writes an audit row');

-- ================================================================ audit_log
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select ok(pg_temp.cnt($$select 1 from public.audit_log where target_id = 'cccccccc-0000-0000-0000-000000000002'$$) >= 3, 'audit_log: an admin can read audit rows');
select pg_temp.rls_denied($$insert into public.audit_log (actor_id, action, target_table) values ('aaaaaaaa-0000-0000-0000-000000000001', 'forged', 'profiles')$$, 'audit_log: even an admin cannot insert rows directly');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.audit_log$$), 0, 'audit_log: an instructor sees nothing');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.audit_log$$), 0, 'audit_log: a learner sees nothing');
select pg_temp.rls_denied($$insert into public.audit_log (actor_id, action, target_table) values ('cccccccc-0000-0000-0000-000000000001', 'forged', 'profiles')$$, 'audit_log: a learner cannot insert rows');
select throws_ok($$select public.write_audit('forged', 'profiles', null)$$, '42501', 'permission denied for function write_audit', 'audit_log: write_audit is not callable by users');
select throws_ok($$select public.notify('cccccccc-0000-0000-0000-000000000001', 'x', 'x', null, null)$$, '42501', 'permission denied for function notify', 'notifications: notify is not callable by users');
select pg_temp.as_anon();
select is(pg_temp.cnt($$select 1 from public.audit_log$$), 0, 'audit_log: anon sees nothing');

-- ================================================================ instructor_applications
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select lives_ok($$insert into public.instructor_applications (id, user_id, headline, expertise, status, decided_by, note)
  values ('a1000000-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002', 'Data teacher', 'Ten years of teaching analytics to adults.', 'approved', 'aaaaaaaa-0000-0000-0000-000000000001', 'self approved')$$,
  'applications: a learner can apply for themselves');
select pg_temp.as_pg();
select ok((select status = 'pending' and decided_by is null and decided_at is null and note is null
           from public.instructor_applications where id = 'a1000000-0000-0000-0000-000000000001'), 'applications: a client cannot pre-set the decision fields');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select pg_temp.rls_denied($$insert into public.instructor_applications (user_id, headline, expertise) values ('cccccccc-0000-0000-0000-000000000001', 'Not me', 'Applying on behalf of someone else.')$$, 'applications: a learner cannot apply for someone else');
select throws_ok($$insert into public.instructor_applications (user_id, headline, expertise) values ('cccccccc-0000-0000-0000-000000000002', 'Second', 'A second pending application.')$$, '23505', null, 'applications: only one pending application per user');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
select pg_temp.rls_denied($$insert into public.instructor_applications (user_id, headline, expertise) values ('cccccccc-0000-0000-0000-000000000003', 'Suspended', 'A suspended user applying to teach.')$$, 'applications: a suspended user cannot apply');
select pg_temp.as_anon();
select pg_temp.rls_denied($$insert into public.instructor_applications (user_id, headline, expertise) values ('cccccccc-0000-0000-0000-000000000001', 'Anon', 'An anonymous visitor applying.')$$, 'applications: anon cannot apply');
select is(pg_temp.cnt($$select 1 from public.instructor_applications$$), 0, 'applications: anon sees nothing');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000002');
select is(pg_temp.cnt($$select 1 from public.instructor_applications where id = 'a1000000-0000-0000-0000-000000000001'$$), 1, 'applications: an applicant can read their own application');
select is(pg_temp.affected($$update public.instructor_applications set status = 'approved' where id = 'a1000000-0000-0000-0000-000000000001'$$), 0, 'applications: an applicant cannot approve their own application');
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.instructor_applications where id = 'a1000000-0000-0000-0000-000000000001'$$), 0, 'applications: another learner cannot read it');
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.instructor_applications set status = 'declined' where id = 'a1000000-0000-0000-0000-000000000001'$$), 0, 'applications: an instructor cannot decide applications');
select pg_temp.as_pg();
select is((select status::text from public.instructor_applications where id = 'a1000000-0000-0000-0000-000000000001'), 'pending', 'applications: the denied updates left it pending');

select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.cnt($$select 1 from public.instructor_applications where id = 'a1000000-0000-0000-0000-000000000001'$$), 1, 'applications: an admin can read applications');
select is(pg_temp.affected($$update public.instructor_applications set status = 'approved', note = 'Welcome' where id = 'a1000000-0000-0000-0000-000000000001'$$), 1, 'applications: an admin can approve');
select pg_temp.as_pg();
select ok((select decided_by = 'aaaaaaaa-0000-0000-0000-000000000001' and decided_at is not null from public.instructor_applications where id = 'a1000000-0000-0000-0000-000000000001'), 'applications: the decision records who decided and when');
select is((select role::text from public.profiles where id = 'cccccccc-0000-0000-0000-000000000002'), 'instructor', 'applications: approval makes the applicant an instructor');
select is((select count(*)::int from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000002' and kind = 'application_approved'), 1, 'applications: approval notifies the applicant');
select is((select count(*)::int from public.audit_log where action = 'application_approved' and target_id = 'a1000000-0000-0000-0000-000000000001' and actor_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1, 'audit: approval writes an audit row');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select throws_ok($$update public.instructor_applications set status = 'declined' where id = 'a1000000-0000-0000-0000-000000000001'$$, 'P0001', 'This application has already been decided', 'applications: a decided application cannot be decided again');

select pg_temp.as_user('cccccccc-0000-0000-0000-000000000001');
select lives_ok($$insert into public.instructor_applications (id, user_id, headline, expertise) values ('a1000000-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000001', 'Newcomer', 'Two years of mentoring junior analysts.')$$, 'applications: a second applicant can apply');
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select is(pg_temp.affected($$update public.instructor_applications set status = 'declined', note = 'Add a sample' where id = 'a1000000-0000-0000-0000-000000000002'$$), 1, 'applications: an admin can decline');
select pg_temp.as_pg();
select is((select role::text from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001'), 'learner', 'applications: declining leaves the applicant a learner');
select is((select body from public.notifications where user_id = 'cccccccc-0000-0000-0000-000000000001' and kind = 'application_declined'), 'Add a sample', 'applications: the decline note reaches the applicant');

select * from finish();
rollback;
