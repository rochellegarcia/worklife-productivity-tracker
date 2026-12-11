-- Task 2.3 checks: Asana tables, RLS and the quarter-only rule.
-- Run in the Supabase SQL Editor AFTER the migration
-- 20261212100000_asana_cache_and_links.sql has run.
-- Test rows are deleted at the end, so no test data is kept.
-- The last result table shows one row per check. Each row should say PASS.
-- If a check fails, the run stops with an error that starts with FAIL.

begin;

-- Setup (runs as the SQL Editor role, so RLS does not apply here) ------

-- A second user, only for this test. Needs the Supabase auth.users columns to accept it.
insert into auth.users (id, email)
values (gen_random_uuid(), 'rls-test-other@example.invalid');

select set_config(
  'test.owner',
  (select id::text from auth.users where email <> 'rls-test-other@example.invalid' order by created_at limit 1),
  true
);
select set_config(
  'test.other',
  (select id::text from auth.users where email = 'rls-test-other@example.invalid'),
  true
);

-- Other user's rows
insert into asana_projects (user_id, gid, name)
values (current_setting('test.other')::uuid, 'other-project', 'Other project');

insert into asana_tasks (user_id, gid, name)
values (current_setting('test.other')::uuid, 'other-task', 'Other task');

insert into asana_connections (user_id)
values (current_setting('test.other')::uuid);

with g as (
  insert into goals (user_id, level, category, title, year)
  values (current_setting('test.other')::uuid, 'year', 'business_career', 'Other year goal', 2027)
  returning id
)
select set_config('test.other_goal', (select id::text from g), true);

-- Owner's rows: one year goal and one quarter goal (Q4 2029, no other goals there)
with y as (
  insert into goals (user_id, level, category, title, year)
  values (current_setting('test.owner')::uuid, 'year', 'business_career', 'Test year goal', 2029)
  returning id
)
select set_config('test.owner_year', (select id::text from y), true);

with q as (
  insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
  values (
    current_setting('test.owner')::uuid, 'quarter', 'main', 'business_career',
    'Test quarter goal', 2029, 4, date '2029-12-15',
    current_setting('test.owner_year')::uuid
  )
  returning id
)
select set_config('test.owner_quarter', (select id::text from q), true);

-- Checks as a signed-in owner (RLS applies from here) -------------------
-- Results are saved with set_config(..., false) so they can be read in the
-- final result table after the commit.

set local role authenticated;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('test.owner'), 'role', 'authenticated')::text,
  true
);

-- 1. Owner cannot see the other user's project cache rows
do $$
begin
  if (select count(*) from asana_projects
      where user_id = current_setting('test.other')::uuid) = 0 then
    perform set_config('test.r1', 'PASS: owner cannot read other user asana_projects', false);
  else
    raise exception 'FAIL 1: owner can read other user asana_projects';
  end if;
end $$;

-- 2. Owner cannot see the other user's task cache rows
do $$
begin
  if (select count(*) from asana_tasks
      where user_id = current_setting('test.other')::uuid) = 0 then
    perform set_config('test.r2', 'PASS: owner cannot read other user asana_tasks', false);
  else
    raise exception 'FAIL 2: owner can read other user asana_tasks';
  end if;
end $$;

-- 3. asana_connections is closed to signed-in users
do $$
begin
  perform 1 from asana_connections;
  raise exception 'FAIL 3: signed-in user can read asana_connections';
exception
  when insufficient_privilege then
    perform set_config('test.r3', 'PASS: asana_connections refused for signed-in users', false);
end $$;

-- 4. Owner cannot write into the cache (no insert policy or grant)
do $$
begin
  insert into asana_tasks (user_id, gid, name)
  values (current_setting('test.owner')::uuid, 'owner-fake-task', 'Fake');
  raise exception 'FAIL 4: signed-in user can insert into asana_tasks';
exception
  when insufficient_privilege then
    perform set_config('test.r4', 'PASS: signed-in user cannot write asana_tasks', false);
end $$;

-- 5. Owner cannot link a task to the other user's goal
do $$
begin
  insert into task_links (user_id, task_gid, goal_id)
  values (current_setting('test.owner')::uuid, 'owner-task-1',
          current_setting('test.other_goal')::uuid);
  raise exception 'FAIL 5: task linked to another user goal';
exception
  when insufficient_privilege or raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
    perform set_config('test.r5', 'PASS: link to another user goal refused (' || sqlerrm || ')', false);
end $$;

-- 6. A link to a YEAR goal is refused (quarter goals only)
do $$
begin
  insert into task_links (user_id, task_gid, goal_id)
  values (current_setting('test.owner')::uuid, 'owner-task-2',
          current_setting('test.owner_year')::uuid);
  raise exception 'FAIL 6: task linked to a year goal';
exception
  when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
    perform set_config('test.r6', 'PASS: link to year goal refused (' || sqlerrm || ')', false);
end $$;

-- 7. A rule on a YEAR goal is refused
do $$
begin
  insert into link_rules (user_id, goal_id, kind, asana_gid, label)
  values (current_setting('test.owner')::uuid,
          current_setting('test.owner_year')::uuid,
          'project', 'owner-project', 'Rule on year goal');
  raise exception 'FAIL 7: rule on a year goal was saved';
exception
  when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
    perform set_config('test.r7', 'PASS: rule on year goal refused (' || sqlerrm || ')', false);
end $$;

-- 8. A link to a QUARTER goal the owner has is allowed
do $$
begin
  insert into task_links (user_id, task_gid, goal_id)
  values (current_setting('test.owner')::uuid, 'owner-task-3',
          current_setting('test.owner_quarter')::uuid);
  perform set_config('test.r8', 'PASS: link to own quarter goal saved', false);
end $$;

-- Cleanup: remove every test row before the commit (a rollback would also erase the results).
-- If a check failed, the error stops the run and nothing is committed.
reset role;

delete from task_links where user_id = current_setting('test.owner')::uuid and task_gid like 'owner-task-%';
delete from link_rules where user_id = current_setting('test.owner')::uuid and asana_gid = 'owner-project';
delete from goals where user_id = current_setting('test.owner')::uuid and title = 'Test quarter goal';
delete from goals where user_id = current_setting('test.owner')::uuid and title = 'Test year goal';
delete from goals where user_id = current_setting('test.other')::uuid;
delete from asana_tasks where user_id = current_setting('test.other')::uuid;
delete from asana_projects where user_id = current_setting('test.other')::uuid;
delete from asana_connections where user_id = current_setting('test.other')::uuid;
delete from auth.users where id = current_setting('test.other')::uuid;

commit;

-- Results (the test rows are already removed)
select 1 as check_no, current_setting('test.r1', true) as result
union all select 2, current_setting('test.r2', true)
union all select 3, current_setting('test.r3', true)
union all select 4, current_setting('test.r4', true)
union all select 5, current_setting('test.r5', true)
union all select 6, current_setting('test.r6', true)
union all select 7, current_setting('test.r7', true)
union all select 8, current_setting('test.r8', true)
order by check_no;
