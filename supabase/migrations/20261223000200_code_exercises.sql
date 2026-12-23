-- Coding exercises: the exercise itself (instructor content) and each learner's saved code.
-- Code runs in the learner's browser, so a pass is reported by the client. It is trusted to the same degree as
-- "Mark complete" on an article: it completes the lesson, and is not proof of anything to a third party.

create table public.code_exercises (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  entry text not null check (entry ~ '^[A-Za-z_][A-Za-z0-9_]{0,59}$'), -- function the tests call, same name in every language
  arg_types text[] not null default '{}' check (arg_types <@ array['json', 'list', 'tree']),
  return_type text not null default 'json' check (return_type in ('json', 'list', 'tree')),
  compare text not null default 'exact' check (compare in ('exact', 'unordered', 'unordered_deep')),
  starter jsonb not null check (jsonb_typeof(starter) = 'object' and starter ?& array['javascript', 'python']),
  solution jsonb not null check (jsonb_typeof(solution) = 'object' and solution ?& array['javascript', 'python']),
  tests jsonb not null check (jsonb_typeof(tests) = 'array' and jsonb_array_length(tests) between 1 and 50),
  hints text[] not null default '{}',
  leetcode jsonb, -- {"number", "title", "slug", "difficulty"}: the matching problem to practise on
  -- Lesson whose animation explains the idea, shown next to the editor.
  video_lesson_id uuid references public.lessons (id) on delete set null,
  updated_at timestamptz not null default now()
);
create index code_exercises_video on public.code_exercises (video_lesson_id);
create trigger code_exercises_touch before update on public.code_exercises for each row execute function public.touch_updated_at();

create table public.code_drafts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade, -- set by trigger
  language text not null check (language in ('javascript', 'python')),
  code text not null check (char_length(code) <= 50000),
  solved_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id, language)
);
create index code_drafts_lesson on public.code_drafts (lesson_id);
create index code_drafts_course on public.code_drafts (course_id);
create trigger code_drafts_course_id before insert on public.code_drafts
  for each row execute function public.set_course_id_from_lesson();

-- Identity never changes, and a solved exercise stays solved while the learner keeps experimenting.
create function public.guard_code_drafts() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    -- The kind matters: solving completes the lesson, which must never be a way around a quiz or an assignment.
    if not exists (
      select 1 from public.code_exercises e join public.lessons l on l.id = e.lesson_id
      where e.lesson_id = new.lesson_id and l.kind = 'code'
    ) then
      raise exception 'This lesson has no coding exercise' using errcode = '23514';
    end if;
  else
    new.user_id := old.user_id;
    new.lesson_id := old.lesson_id;
    new.course_id := old.course_id;
    new.language := old.language;
    new.solved_at := coalesce(old.solved_at, new.solved_at);
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger code_drafts_guard before insert or update on public.code_drafts
  for each row execute function public.guard_code_drafts();

create function public.complete_on_solved() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.solved_at is not null then
    insert into public.lesson_progress (user_id, lesson_id, course_id, status)
    values (new.user_id, new.lesson_id, new.course_id, 'completed')
    on conflict (user_id, lesson_id) do update set status = 'completed';
  end if;
  return null;
end $$;
create trigger code_drafts_solved after insert or update of solved_at on public.code_drafts
  for each row execute function public.complete_on_solved();
revoke execute on function public.complete_on_solved() from public, anon, authenticated;

-- Same guard as before, plus: a coding exercise completes only by passing its tests.
create or replace function public.guard_lesson_progress() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_kind public.lesson_kind;
begin
  if tg_op = 'UPDATE' then
    new.user_id := old.user_id;
    new.lesson_id := old.lesson_id;
    new.course_id := old.course_id;
    if old.status = 'completed' then
      new.status := 'completed';
      new.completed_at := old.completed_at;
      return new;
    end if;
  end if;

  if new.status = 'completed' then
    new.completed_at := coalesce(new.completed_at, now());
    if not public.is_privileged() then
      select kind into v_kind from public.lessons where id = new.lesson_id;
      if v_kind = 'quiz' then
        raise exception 'Pass the quiz to complete this lesson' using errcode = '23514';
      elsif v_kind = 'assignment' then
        raise exception 'Submit the assignment to complete this lesson' using errcode = '23514';
      elsif v_kind = 'code' then
        raise exception 'Pass every test to complete this lesson' using errcode = '23514';
      end if;
    end if;
  else
    new.completed_at := null;
  end if;
  return new;
end $$;

alter table public.code_exercises enable row level security;
alter table public.code_drafts enable row level security;

create policy code_exercises_read on public.code_exercises for select to anon, authenticated
  using (public.can_view_lesson_content(lesson_id));
create policy code_exercises_write on public.code_exercises for all to authenticated
  using ((public.owns_lesson(lesson_id) and public.is_active()) or public.is_admin())
  with check ((public.owns_lesson(lesson_id) and public.is_active()) or public.is_admin());

create policy code_drafts_read on public.code_drafts for select to authenticated
  using (user_id = (select auth.uid()) or public.owns_course(course_id) or public.is_admin());
create policy code_drafts_insert on public.code_drafts for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active() and public.is_enrolled(course_id));
create policy code_drafts_update on public.code_drafts for update to authenticated
  using (user_id = (select auth.uid()) and public.is_active() and public.is_enrolled(course_id))
  with check (user_id = (select auth.uid()) and public.is_active() and public.is_enrolled(course_id));
