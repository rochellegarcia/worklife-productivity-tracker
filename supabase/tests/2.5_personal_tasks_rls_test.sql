-- Task 2.5 checks: personal tasks, RLS and the quarter-only rule.
-- Run in the Supabase SQL Editor AFTER the migration
-- 20261212110000_personal_tasks.sql has run.
-- Test rows are deleted at the end, so no test data is kept.
-- The last result table shows one row per check. Each row should say PASS.
-- If a check fails, the run stops with an error that starts with FAIL.

begin;

-- Setup (runs as the SQL Editor role, so RLS does not apply here) ------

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

-- Other user's rows: a personal task and a year goal
insert into personal_tasks (user_id, title, category)
values (current_setting('test.other')::uuid, 'Test personal task other', 'money');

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

-- 1. Owner cannot read the other user's personal tasks
do $$
begin
  if (select count(*) from personal_tasks
      where user_id = current_setting('test.other')::uuid) = 0 then
    perform set_config('test.r1', 'PASS: owner cannot read other user personal_tasks', false);
  else
    raise exception 'FAIL 1: owner can read other user personal_tasks';
  end if;
end $$;

-- 2. Owner cannot change the other user's personal task
do $$
declare
  n int;
begin
  update personal_tasks set title = 'Changed by owner'
  where user_id = current_setting('test.other')::uuid;
  get diagnostics n = row_count;
  if n = 0 then
    perform set_config('test.r2', 'PASS: owner cannot update other user personal_tasks', false);
  else
    raise exception 'FAIL 2: owner updated % row(s) of another user', n;
  end if;
end $$;

-- 3. Owner cannot delete the other user's personal task
do $$
declare
  n int;
begin
  delete from personal_tasks
  where user_id = current_setting('test.other')::uuid;
  get diagnostics n = row_count;
  if n = 0 then
    perform set_config('test.r3', 'PASS: owner cannot delete other user personal_tasks', false);
  else
    raise exception 'FAIL 3: owner deleted % row(s) of another user', n;
  end if;
end $$;

-- 4. Owner cannot insert a personal task for another user
do $$
begin
  insert into personal_tasks (user_id, title, category)
  values (current_setting('test.other')::uuid, 'Test fake for other', 'money');
  raise exception 'FAIL 4: owner inserted a personal task for another user';
exception
  when insufficient_privilege then
    perform set_config('test.r4', 'PASS: owner cannot insert for another user', false);
end $$;

-- 5. Owner can add a personal task with no goal link
do $$
begin
  insert into personal_tasks (user_id, title, category)
  values (current_setting('test.owner')::uuid, 'Test personal task own', 'personal_health');
  perform set_config('test.r5', 'PASS: personal task without a goal saved', false);
end $$;

-- 6. A personal task can link to the owner's QUARTER goal
do $$
begin
  insert into personal_tasks (user_id, title, category, goal_id)
  values (current_setting('test.owner')::uuid, 'Test personal task quarter', 'money',
          current_setting('test.owner_quarter')::uuid);
  perform set_config('test.r6', 'PASS: personal task linked to own quarter goal saved', false);
end $$;

-- 7. A personal task linked to a YEAR goal is refused
do $$
begin
  insert into personal_tasks (user_id, title, category, goal_id)
  values (current_setting('test.owner')::uuid, 'Test personal task year', 'money',
          current_setting('test.owner_year')::uuid);
  raise exception 'FAIL 7: personal task linked to a year goal was saved';
exception
  when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
    perform set_config('test.r7', 'PASS: link to year goal refused (' || sqlerrm || ')', false);
end $$;

-- 8. A personal task cannot link to another user's goal
do $$
begin
  insert into personal_tasks (user_id, title, category, goal_id)
  values (current_setting('test.owner')::uuid, 'Test personal task other goal', 'money',
          current_setting('test.other_goal')::uuid);
  raise exception 'FAIL 8: personal task linked to another user goal was saved';
exception
  when insufficient_privilege or raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
    perform set_config('test.r8', 'PASS: link to another user goal refused (' || sqlerrm || ')', false);
end $$;

-- Cleanup: remove every test row before the commit.
-- If a check failed, the error stops the run and nothing is committed.
reset role;

delete from personal_tasks where user_id = current_setting('test.owner')::uuid and title like 'Test personal task%';
delete from personal_tasks where user_id = current_setting('test.other')::uuid;
delete from goals where user_id = current_setting('test.owner')::uuid and title = 'Test quarter goal';
delete from goals where user_id = current_setting('test.owner')::uuid and title = 'Test year goal';
delete from goals where user_id = current_setting('test.other')::uuid;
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
