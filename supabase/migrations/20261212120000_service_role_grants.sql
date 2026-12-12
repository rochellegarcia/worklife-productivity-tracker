-- Task 6.1 fix: grants for the server (service role) on the Asana tables.
-- Supabase does not grant API access to new tables automatically (plan §6),
-- so the server key needs these grants too. The service role bypasses RLS,
-- so no policies are needed for it. Browser roles (anon, authenticated) are
-- unchanged: asana_connections still has no access for them.

grant select, insert, update, delete on asana_connections to service_role;
grant select, insert, update, delete on asana_projects to service_role;
grant select, insert, update, delete on asana_tasks to service_role;
