-- Coding exercises. On its own because a new enum value cannot be used in the transaction that adds it.
alter type public.lesson_kind add value if not exists 'code';
