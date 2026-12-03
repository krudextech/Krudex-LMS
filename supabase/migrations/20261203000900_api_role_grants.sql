-- Hosted Supabase projects created from late 2026 no longer grant the API roles access to new public tables by default
-- (the local stack still does). Grant the same table/sequence access the local stack gives; row-level security, which is
-- on for every table, still decides what each role can see and change. No-op where the grants already exist.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
