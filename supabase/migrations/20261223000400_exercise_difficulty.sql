-- An exercise states its own difficulty and no longer links to a problem on another site.
-- Databases that ran an earlier version of 20261223000200 still have that link: a jsonb column besides starter,
-- solution and tests. Keep its difficulty, then drop it. On a new database only the first statement matters, and it does nothing.
alter table public.code_exercises add column if not exists difficulty text check (difficulty in ('Easy', 'Medium', 'Hard'));

do $$
declare
  v_link text;
begin
  select column_name into v_link from information_schema.columns
  where table_schema = 'public' and table_name = 'code_exercises' and data_type = 'jsonb'
    and column_name not in ('starter', 'solution', 'tests');
  if v_link is not null then
    execute format('update public.code_exercises set difficulty = %1$I ->> ''difficulty'' where %1$I is not null', v_link);
    execute format('alter table public.code_exercises drop column %I', v_link);
  end if;
end $$;
