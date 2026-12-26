-- pgTAP: 10_launch_basics (docs/TRD.md section 5). Fixtures are created inside the transaction and rolled back.
begin;
-- Hosted test runs log in as a helper role without access to the extensions schema; act as postgres, as locally.
set local role postgres;
set local search_path = public, extensions;
create extension if not exists pgtap with schema extensions;
select plan(39);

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

-- users: ADMIN | INS owns lb-big | OTH another instructor | L1 enrolled | SUS suspended
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email, json_build_object('full_name', name)::jsonb, now(), now(), now()
from (values
  ('aaaaaaaa-1000-0000-0000-000000000001', 'admin@lb.test', 'LB Admin'),
  ('bbbbbbbb-1000-0000-0000-000000000001', 'ins@lb.test', 'LB Instructor'),
  ('bbbbbbbb-1000-0000-0000-000000000002', 'oth@lb.test', 'LB Other'),
  ('cccccccc-1000-0000-0000-000000000001', 'l1@lb.test', 'LB Learner'),
  ('cccccccc-1000-0000-0000-000000000002', 'sus@lb.test', 'LB Suspended')) as v(id, email, name);
update public.profiles set role = 'admin' where id = 'aaaaaaaa-1000-0000-0000-000000000001';
update public.profiles set role = 'instructor' where id in ('bbbbbbbb-1000-0000-0000-000000000001', 'bbbbbbbb-1000-0000-0000-000000000002');
update public.profile_private set suspended = true where user_id = 'cccccccc-1000-0000-0000-000000000002';

insert into public.courses (id, instructor_id, slug, title, status, published_at) values
  ('e0000000-1000-0000-0000-000000000001', 'bbbbbbbb-1000-0000-0000-000000000001', 'lb-one', 'LB One Lesson', 'published', now()),
  ('e0000000-1000-0000-0000-000000000002', 'bbbbbbbb-1000-0000-0000-000000000001', 'lb-big', 'LB Big', 'published', now());
insert into public.modules (id, course_id, title, position) values
  ('f0000000-1000-0000-0000-000000000001', 'e0000000-1000-0000-0000-000000000001', 'm', 0),
  ('f0000000-1000-0000-0000-000000000002', 'e0000000-1000-0000-0000-000000000002', 'm', 0);
insert into public.lessons (id, module_id, title, kind, position) values
  ('10000000-1000-0000-0000-000000000001', 'f0000000-1000-0000-0000-000000000001', 'only', 'article', 0);
insert into public.lessons (module_id, title, kind, position)
select 'f0000000-1000-0000-0000-000000000002', 'l' || n, 'article', n from generate_series(0, 99) n;

-- ================================================================ certificates keep the names they were issued to
insert into public.enrollments (user_id, course_id) values ('cccccccc-1000-0000-0000-000000000001', 'e0000000-1000-0000-0000-000000000001');
insert into public.lesson_progress (user_id, lesson_id, course_id, status)
values ('cccccccc-1000-0000-0000-000000000001', '10000000-1000-0000-0000-000000000001', 'e0000000-1000-0000-0000-000000000001', 'completed');
select is((select learner_name || '|' || course_title || '|' || instructor_name from public.certificates where user_id = 'cccccccc-1000-0000-0000-000000000001'),
  'LB Learner|LB One Lesson|LB Instructor', 'certificate: names are recorded when it is issued');
select set_config('lb.code', (select code from public.certificates where user_id = 'cccccccc-1000-0000-0000-000000000001'), true);

select pg_temp.as_user('cccccccc-1000-0000-0000-000000000001');
select lives_ok($$update public.profiles set full_name = 'Somebody Else' where id = 'cccccccc-1000-0000-0000-000000000001'$$, 'certificate: the learner renames their account');
update public.certificates set learner_name = 'Somebody Else' where user_id = 'cccccccc-1000-0000-0000-000000000001';
select pg_temp.as_pg();
update public.courses set title = 'LB Renamed' where id = 'e0000000-1000-0000-0000-000000000001';
select pg_temp.as_anon();
select is((select learner_name from public.verify_certificate(current_setting('lb.code'))), 'LB Learner', 'certificate: renaming the account does not rename it, nor can the learner edit it');
select is((select course_title from public.verify_certificate(lower(current_setting('lb.code')) || ' ')), 'LB One Lesson', 'certificate: renaming the course does not rename it');
select is((select count(*)::int from public.verify_certificate('NOPE')), 0, 'certificate: an unknown code finds nothing');

-- ================================================================ contact form
select lives_ok($$select public.send_support_message('Vera Visitor', 'vera@lb.test', 'course', 'I cannot open the second lesson.')$$, 'contact: a visitor can write');
select is((select count(*)::int from public.support_messages), 0, 'contact: a visitor cannot read messages');
select throws_ok($$insert into public.support_messages (name, email, topic, body) values ('x', 'x@lb.test', 'other', 'direct insert here')$$, '42501', null, 'contact: no direct insert');
select throws_ok($$select public.send_support_message('Vera', 'vera@lb.test', 'spam', 'A message long enough.')$$, '23514', null, 'contact: an unknown topic is rejected');
select throws_ok($$select public.send_support_message('Vera', 'not-an-email', 'other', 'A message long enough.')$$, '23514', null, 'contact: a bad email is rejected');
select throws_ok($$select public.send_support_message('Vera', 'vera@lb.test', 'other', 'short')$$, '23514', null, 'contact: a very short message is rejected');
select throws_ok($$select public.close_support_message(gen_random_uuid(), true)$$, '42501', null, 'contact: a visitor cannot close messages');

select pg_temp.as_user('cccccccc-1000-0000-0000-000000000002');
select lives_ok($$select public.send_support_message('LB Suspended', 'sus@lb.test', 'account', 'Why is my account suspended?')$$, 'contact: a suspended user can write');
select is((select count(*)::int from public.support_messages), 0, 'contact: a sender cannot read messages');
select pg_temp.as_pg();
select is((select user_id from public.support_messages where email = 'sus@lb.test'), 'cccccccc-1000-0000-0000-000000000002'::uuid, 'contact: a signed-in sender is recorded');
select is((select user_id from public.support_messages where email = 'vera@lb.test'), null, 'contact: a visitor has no account on the message');
select is((select count(*)::int from public.notifications where user_id = 'aaaaaaaa-1000-0000-0000-000000000001' and kind = 'support_message'), 2, 'contact: admins are notified of each message');

select pg_temp.as_anon();
select lives_ok($$select public.send_support_message('Vera', 'Vera@lb.test', 'other', 'Message number ' || n || '.') from generate_series(2, 5) n$$, 'contact: five messages a day are fine');
select throws_ok($$select public.send_support_message('Vera', 'VERA@lb.test', 'other', 'Message number six.')$$, 'P0001', null, 'contact: the sixth from one address is refused');
select lives_ok($$select public.send_support_message('Omar', 'omar@lb.test', 'other', 'Somebody else is not blocked.')$$, 'contact: other people are not blocked');

select pg_temp.as_user('bbbbbbbb-1000-0000-0000-000000000001');
select is((select count(*)::int from public.support_messages), 0, 'contact: an instructor cannot read messages');
select pg_temp.as_user('aaaaaaaa-1000-0000-0000-000000000001');
select cmp_ok((select count(*)::int from public.support_messages where email like '%@lb.test'), '=', 7, 'contact: an admin reads every message');
select throws_ok($$update public.support_messages set body = 'changed by an admin'$$, '42501', null, 'contact: not even an admin rewrites a message');
select lives_ok($$select public.close_support_message((select id from public.support_messages where email = 'omar@lb.test'), true)$$, 'contact: an admin closes a message');
select is((select closed_by from public.support_messages where email = 'omar@lb.test'), 'aaaaaaaa-1000-0000-0000-000000000001'::uuid, 'contact: who closed it is recorded');
select lives_ok($$select public.close_support_message((select id from public.support_messages where email = 'omar@lb.test'), false)$$, 'contact: an admin reopens a message');
select is((select closed_at from public.support_messages where email = 'omar@lb.test'), null, 'contact: a reopened message is open');
select throws_ok($$select public.close_support_message(gen_random_uuid(), true)$$, 'P0002', null, 'contact: a missing message is reported');

-- ================================================================ roster: 20 learners on 100 lessons is 1,500 progress rows
select pg_temp.as_pg();
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
select ('dddddddd-1000-0000-0000-' || lpad(n::text, 12, '0'))::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'r' || n || '@lb.test', json_build_object('full_name', 'Roster ' || lpad(n::text, 2, '0'))::jsonb, now(), now(), now()
from generate_series(1, 20) n;
insert into public.enrollments (user_id, course_id)
select ('dddddddd-1000-0000-0000-' || lpad(n::text, 12, '0'))::uuid, 'e0000000-1000-0000-0000-000000000002' from generate_series(1, 20) n;
insert into public.lesson_progress (user_id, lesson_id, course_id, status)
select ('dddddddd-1000-0000-0000-' || lpad(n::text, 12, '0'))::uuid, l.id, l.course_id, 'completed'
from generate_series(1, 20) n join public.lessons l on l.course_id = 'e0000000-1000-0000-0000-000000000002' and l.position < 75;

select pg_temp.as_user('bbbbbbbb-1000-0000-0000-000000000001');
select is((select count(*)::int from public.course_roster('e0000000-1000-0000-0000-000000000002', p_limit => 100) where progress = 75), 20, 'roster: every learner has the right progress past 1,000 progress rows');
select is((select count(*)::int || '/' || max(total_count) from public.course_roster('e0000000-1000-0000-0000-000000000002', p_limit => 5, p_offset => 5)), '5/20', 'roster: a page carries the full count');
select is((select string_agg(full_name, ',') from public.course_roster('e0000000-1000-0000-0000-000000000002', 'ROSTER 07')), 'Roster 07', 'roster: search ignores case');
select is((select count(*)::int from public.course_roster('e0000000-1000-0000-0000-000000000002', '%')), 0, 'roster: a wildcard is searched for literally');
select is((select full_name from public.course_roster('e0000000-1000-0000-0000-000000000002', p_sort => 'name', p_limit => 1)), 'Roster 01', 'roster: sorts by name');
select is(public.course_analytics('e0000000-1000-0000-0000-000000000002') ->> 'active_7d', '20', 'analytics: active learners are counted past 1,000 progress rows');
select is(public.course_analytics('e0000000-1000-0000-0000-000000000002') -> 'quiz_average', 'null'::jsonb, 'analytics: no attempts means no average');
select pg_temp.as_user('bbbbbbbb-1000-0000-0000-000000000002');
select throws_ok($$select * from public.course_roster('e0000000-1000-0000-0000-000000000002')$$, '42501', null, 'roster: another instructor cannot read it');
select pg_temp.as_user('dddddddd-1000-0000-0000-000000000001');
select throws_ok($$select * from public.course_roster('e0000000-1000-0000-0000-000000000002')$$, '42501', null, 'roster: a learner cannot read it');
select pg_temp.as_anon();
select throws_ok($$select * from public.course_roster('e0000000-1000-0000-0000-000000000002')$$, '42501', null, 'roster: a visitor cannot call it');
select pg_temp.as_user('aaaaaaaa-1000-0000-0000-000000000001');
select is((select count(*)::int from public.course_roster('e0000000-1000-0000-0000-000000000002')), 20, 'roster: an admin can read it');

select pg_temp.as_pg();
select * from finish();
rollback;
