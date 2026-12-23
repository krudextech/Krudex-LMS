-- Student features: Q&A, announcements, reviews, saved courses, bookmarks, due dates, leaving a course.

-- ---------------------------------------------------------------- planning
alter table public.lessons add column due_after_days int check (due_after_days between 1 and 365); -- counted from enrollment
alter table public.enrollments add column target_date date; -- the learner's own finish date
alter table public.profile_private add column study_days smallint[] not null default '{}'
  check (study_days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]); -- ISO weekdays, Monday = 1

-- Leaving keeps progress, notes and code, so joining again picks up where the learner stopped.
create policy enrollments_delete on public.enrollments for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_active() and completed_at is null);

-- ---------------------------------------------------------------- saved courses and bookmarks
create table public.saved_courses (
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, course_id)
);
create index saved_courses_course on public.saved_courses (course_id);

create table public.bookmarks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index bookmarks_lesson on public.bookmarks (lesson_id);

-- ---------------------------------------------------------------- Q&A
-- Learner profiles are private (20261203001000), so posts carry the author's name, copied by trigger and never
-- taken from the client.
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade, -- set by trigger
  user_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null default '',
  title text not null check (char_length(title) between 5 and 160),
  body text not null default '' check (char_length(body) <= 5000),
  resolved boolean not null default false,
  reply_count int not null default 0,
  created_at timestamptz not null default now()
);
create index questions_lesson on public.questions (lesson_id, created_at desc);
create index questions_course on public.questions (course_id, created_at desc);
create index questions_user on public.questions (user_id);

create table public.replies (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null default '',
  by_instructor boolean not null default false,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index replies_question on public.replies (question_id, created_at);
create index replies_user on public.replies (user_id);

create trigger questions_course_id before insert on public.questions
  for each row execute function public.set_course_id_from_lesson();

create function public.stamp_question() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    select full_name into new.author_name from public.profiles where id = new.user_id;
    new.resolved := false;
    new.reply_count := 0;
  elsif pg_trigger_depth() = 1 then
    -- People may only change whether the question is resolved; the reply counter updates from its own trigger.
    new := jsonb_populate_record(old, jsonb_build_object('resolved', new.resolved));
  end if;
  return new;
end $$;
create trigger questions_stamp before insert or update on public.questions for each row execute function public.stamp_question();

create function public.stamp_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select full_name into new.author_name from public.profiles where id = new.user_id;
  select c.instructor_id = new.user_id into new.by_instructor
  from public.questions q join public.courses c on c.id = q.course_id where q.id = new.question_id;
  new.by_instructor := coalesce(new.by_instructor, false);
  return new;
end $$;
create trigger replies_stamp before insert on public.replies for each row execute function public.stamp_reply();

create function public.after_question() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
begin
  select instructor_id into v_owner from public.courses where id = new.course_id;
  if v_owner <> new.user_id then
    perform public.notify(v_owner, 'question_asked', new.author_name || ' asked a question', new.title, '/studio/questions');
  end if;
  return null;
end $$;
create trigger questions_notify after insert on public.questions for each row execute function public.after_question();

create function public.after_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  q record;
begin
  if tg_op = 'DELETE' then
    update public.questions set reply_count = greatest(reply_count - 1, 0) where id = old.question_id;
    return null;
  end if;
  update public.questions set reply_count = reply_count + 1 where id = new.question_id;
  select qq.user_id, qq.title, qq.lesson_id, c.slug into q
  from public.questions qq join public.courses c on c.id = qq.course_id where qq.id = new.question_id;
  if q.user_id <> new.user_id then
    perform public.notify(q.user_id, 'question_answered', new.author_name || ' replied to your question', q.title,
      '/learn/' || q.slug || '/' || q.lesson_id || '?panel=questions');
  end if;
  return null;
end $$;
create trigger replies_after after insert or delete on public.replies for each row execute function public.after_reply();

-- ---------------------------------------------------------------- announcements
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 160),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index announcements_course on public.announcements (course_id, created_at desc);

create function public.after_announcement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, kind, title, body, link)
  select e.user_id, 'announcement', c.title || ': ' || new.title, left(new.body, 200), '/my-learning/' || c.slug
  from public.enrollments e join public.courses c on c.id = e.course_id
  where e.course_id = new.course_id;
  return null;
end $$;
create trigger announcements_notify after insert on public.announcements for each row execute function public.after_announcement();

-- ---------------------------------------------------------------- reviews
alter table public.courses add column rating_avg numeric(3, 2);
alter table public.courses add column rating_count int not null default 0;

create table public.reviews (
  course_id uuid not null references public.courses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null default '',
  rating int not null check (rating between 1 and 5),
  body text not null default '' check (char_length(body) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (course_id, user_id)
);
create index reviews_course on public.reviews (course_id, created_at desc);
create index reviews_user on public.reviews (user_id);

create function public.stamp_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.course_id := old.course_id;
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;
  select full_name into new.author_name from public.profiles where id = new.user_id;
  new.updated_at := now();
  return new;
end $$;
create trigger reviews_stamp before insert or update on public.reviews for each row execute function public.stamp_review();

create function public.refresh_rating() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_course uuid := coalesce(new.course_id, old.course_id);
begin
  update public.courses c
  set rating_avg = r.avg, rating_count = r.n
  from (select round(avg(rating), 2) as avg, count(*)::int as n from public.reviews where course_id = v_course) r
  where c.id = v_course;
  return null;
end $$;
create trigger reviews_rating after insert or update or delete on public.reviews for each row execute function public.refresh_rating();

-- Same guard as before, plus: instructors cannot set their own rating.
create or replace function public.guard_courses() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_privileged() then
      new.status := 'draft';
      new.published_at := null;
      new.review_note := null;
      new.enrollment_count := 0;
      new.rating_avg := null;
      new.rating_count := 0;
    end if;
    return new;
  end if;

  if not public.is_privileged() then
    if new.instructor_id is distinct from old.instructor_id then
      raise exception 'Course owner cannot be changed' using errcode = '42501';
    end if;
    if new.status is distinct from old.status and not (old.status = 'draft' and new.status = 'in_review') then
      raise exception 'Only an admin can publish, return or archive a course' using errcode = '42501';
    end if;
    new.published_at := old.published_at;
    new.review_note := old.review_note;
    new.enrollment_count := old.enrollment_count;
    new.rating_avg := old.rating_avg;
    new.rating_count := old.rating_count;
  elsif new.status = 'published' and old.status is distinct from 'published' then
    new.published_at := coalesce(old.published_at, now());
  end if;
  return new;
end $$;

create or replace view public.course_cards with (security_invoker = true) as
select
  c.id, c.slug, c.title, c.subtitle, c.summary, c.level, c.status, c.cover_path, c.cover_seed,
  c.published_at, c.enrollment_count, c.search, c.category_id, c.instructor_id,
  cat.slug as category_slug, cat.name as category_name, cat.glyph as category_glyph,
  p.full_name as instructor_name,
  coalesce(ls.lesson_count, 0) as lesson_count,
  coalesce(ls.duration_sec, 0) as duration_sec,
  c.rating_avg, c.rating_count
from public.courses c
join public.profiles p on p.id = c.instructor_id
left join public.categories cat on cat.id = c.category_id
left join lateral (
  select count(*)::int as lesson_count, sum(l.duration_sec)::int as duration_sec
  from public.lessons l where l.course_id = c.id
) ls on true;

-- ---------------------------------------------------------------- RLS
alter table public.saved_courses enable row level security;
alter table public.bookmarks enable row level security;
alter table public.questions enable row level security;
alter table public.replies enable row level security;
alter table public.announcements enable row level security;
alter table public.reviews enable row level security;

-- Taking part in a course: enrolled, teaching it, or admin. A free preview is not enough.
create function public.in_course(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_enrolled(cid) or public.owns_course(cid) or public.is_admin()
$$;

create policy saved_read on public.saved_courses for select to authenticated using (user_id = (select auth.uid()));
create policy saved_insert on public.saved_courses for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active() and public.can_view_course(course_id));
create policy saved_delete on public.saved_courses for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_active());

create policy bookmarks_read on public.bookmarks for select to authenticated using (user_id = (select auth.uid()));
create policy bookmarks_insert on public.bookmarks for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active() and public.can_view_lesson_content(lesson_id));
create policy bookmarks_delete on public.bookmarks for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_active());

create policy questions_read on public.questions for select to authenticated using (public.in_course(course_id));
create policy questions_insert on public.questions for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active() and public.in_course(course_id));
create policy questions_update on public.questions for update to authenticated
  using (((user_id = (select auth.uid()) or public.owns_course(course_id)) and public.is_active()) or public.is_admin())
  with check (((user_id = (select auth.uid()) or public.owns_course(course_id)) and public.is_active()) or public.is_admin());
create policy questions_delete on public.questions for delete to authenticated
  using (((user_id = (select auth.uid()) or public.owns_course(course_id)) and public.is_active()) or public.is_admin());

create policy replies_read on public.replies for select to authenticated
  using (exists (select 1 from public.questions q where q.id = question_id and public.in_course(q.course_id)));
create policy replies_insert on public.replies for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active()
    and exists (select 1 from public.questions q where q.id = question_id and public.in_course(q.course_id)));
create policy replies_delete on public.replies for delete to authenticated
  using ((public.is_active() and (user_id = (select auth.uid())
      or exists (select 1 from public.questions q where q.id = question_id and public.owns_course(q.course_id))))
    or public.is_admin());

create policy announcements_read on public.announcements for select to authenticated using (public.in_course(course_id));
create policy announcements_insert on public.announcements for insert to authenticated
  with check ((public.owns_course(course_id) and public.is_active()) or public.is_admin());
create policy announcements_delete on public.announcements for delete to authenticated
  using ((public.owns_course(course_id) and public.is_active()) or public.is_admin());

-- Reviews are public with the course. Only enrolled learners write them, never the instructor.
create policy reviews_read on public.reviews for select to anon, authenticated using (public.can_view_course(course_id));
create policy reviews_insert on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active() and public.is_enrolled(course_id) and not public.owns_course(course_id));
create policy reviews_update on public.reviews for update to authenticated
  using (user_id = (select auth.uid()) and public.is_active() and public.is_enrolled(course_id))
  with check (user_id = (select auth.uid()) and public.is_active() and public.is_enrolled(course_id));
create policy reviews_delete on public.reviews for delete to authenticated
  using ((user_id = (select auth.uid()) and public.is_active()) or public.is_admin());

revoke execute on function public.stamp_question() from public, anon, authenticated;
revoke execute on function public.stamp_reply() from public, anon, authenticated;
revoke execute on function public.after_question() from public, anon, authenticated;
revoke execute on function public.after_reply() from public, anon, authenticated;
revoke execute on function public.after_announcement() from public, anon, authenticated;
revoke execute on function public.stamp_review() from public, anon, authenticated;
revoke execute on function public.refresh_rating() from public, anon, authenticated;
