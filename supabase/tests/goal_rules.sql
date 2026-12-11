-- Task 2.2 database checks for goal rules (plan §11).
--
-- Each check either passes (a valid row is accepted, or a bad row is refused)
-- or raises an error that stops the whole script.
-- Everything runs inside one transaction and is rolled back at the end, so
-- no test data is left behind, even on the real database.
--
-- Run it in the Supabase SQL Editor, or with psql. It needs at least one row
-- in auth.users (any existing user works).

begin;

do $$
declare
  uid   uuid := (select id from auth.users limit 1);
  y27   uuid;   -- year goal 2027
  y28   uuid;   -- year goal 2028
  vis   uuid;   -- vision goal
  q1main uuid;
  q2main uuid;
  s_id  uuid;
begin
  if uid is null then
    raise exception 'no user in auth.users; cannot run goal rule checks';
  end if;

  -- Setup: parents ------------------------------------------------------
  insert into goals (user_id, level, category, title, year)
  values (uid, 'year', 'money', 'Year 2027', 2027) returning id into y27;

  insert into goals (user_id, level, category, title, year)
  values (uid, 'year', 'money', 'Year 2028', 2028) returning id into y28;

  insert into goals (user_id, level, category, title, target_year)
  values (uid, 'vision', 'money', 'Vision', 2030) returning id into vis;

  -- PASS: a valid Main goal in Q1 2027 -----------------------------------
  insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
  values (uid, 'quarter', 'main', 'money', 'Main Q1', 2027, 1, '2027-03-31', y27)
  returning id into q1main;
  raise notice 'PASS: valid main goal is accepted';

  -- PASS: four valid Sub goals in Q1 2027 -------------------------------
  for i in 1..4 loop
    insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
    values (uid, 'quarter', 'sub', 'money', 'Sub ' || i, 2027, 1, '2027-03-15', y27);
  end loop;
  raise notice 'PASS: four sub goals in one quarter are accepted';

  -- PASS: a valid Main goal in Q2 2027, deadline on the first day -----
  insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
  values (uid, 'quarter', 'main', 'money', 'Main Q2', 2027, 2, '2027-04-01', y27)
  returning id into q2main;
  raise notice 'PASS: deadline on the first day of the quarter is accepted';

  -- REFUSE: a second Main goal in Q1 2027 -------------------------------
  begin
    insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
    values (uid, 'quarter', 'main', 'money', 'Second main', 2027, 1, '2027-02-01', y27);
    raise exception 'FAILED: second main goal was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: second main goal in a quarter is refused (%)', sqlerrm;
  end;

  -- REFUSE: a fifth Sub goal in Q1 2027 ---------------------------------
  begin
    insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
    values (uid, 'quarter', 'sub', 'money', 'Sub 5', 2027, 1, '2027-03-10', y27);
    raise exception 'FAILED: fifth sub goal was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: fifth sub goal in a quarter is refused (%)', sqlerrm;
  end;

  -- REFUSE: quarter goal with no parent ---------------------------------
  begin
    insert into goals (user_id, level, role, category, title, year, quarter, deadline)
    values (uid, 'quarter', 'sub', 'money', 'No parent', 2027, 3, '2027-08-01');
    raise exception 'FAILED: quarter goal without parent was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: quarter goal without a parent is refused (%)', sqlerrm;
  end;

  -- REFUSE: quarter goal whose parent is a vision -----------------------
  begin
    insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
    values (uid, 'quarter', 'sub', 'money', 'Parent is vision', 2027, 3, '2027-08-01', vis);
    raise exception 'FAILED: quarter goal under a vision was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: quarter goal under a vision is refused (%)', sqlerrm;
  end;

  -- REFUSE: quarter goal whose parent is a year goal for another year --
  begin
    insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
    values (uid, 'quarter', 'sub', 'money', 'Wrong year', 2027, 3, '2027-08-01', y28);
    raise exception 'FAILED: quarter goal under another year was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: quarter goal under a year goal for another year is refused (%)', sqlerrm;
  end;

  -- REFUSE: deadline after the end of the quarter -----------------------
  begin
    insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
    values (uid, 'quarter', 'sub', 'money', 'Late', 2027, 2, '2027-07-01', y27);
    raise exception 'FAILED: deadline outside the quarter was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: deadline after the quarter is refused (%)', sqlerrm;
  end;

  -- REFUSE: deadline before the start of the quarter --------------------
  begin
    insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
    values (uid, 'quarter', 'sub', 'money', 'Early', 2027, 2, '2027-03-31', y27);
    raise exception 'FAILED: deadline before the quarter was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: deadline before the quarter is refused (%)', sqlerrm;
  end;

  -- REFUSE: quarter goal with no deadline -------------------------------
  begin
    insert into goals (user_id, level, role, category, title, year, quarter, parent_id)
    values (uid, 'quarter', 'sub', 'money', 'No deadline', 2027, 2, y27);
    raise exception 'FAILED: quarter goal without deadline was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: quarter goal without a deadline is refused (%)', sqlerrm;
  end;

  -- REFUSE: role set on a year goal -------------------------------------
  begin
    insert into goals (user_id, level, role, category, title, year)
    values (uid, 'year', 'sub', 'money', 'Year with role', 2029);
    raise exception 'FAILED: year goal with a role was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: role on a year goal is refused (%)', sqlerrm;
  end;

  -- REFUSE: vision without a target year --------------------------------
  begin
    insert into goals (user_id, level, category, title)
    values (uid, 'vision', 'money', 'Vision without year');
    raise exception 'FAILED: vision without target year was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: vision without a target year is refused (%)', sqlerrm;
  end;

  -- REFUSE: moving a Sub into a full quarter (update path) --------------
  -- Q2 2027 has room, so fill it with 4 subs first, then try a 5th by update.
  for i in 1..4 loop
    insert into goals (user_id, level, role, category, title, year, quarter, deadline, parent_id)
    values (uid, 'quarter', 'sub', 'money', 'Q2 sub ' || i, 2027, 2, '2027-05-01', y27);
  end loop;

  select id into s_id from goals where title = 'Sub 1' limit 1;
  begin
    update goals set quarter = 2, deadline = '2027-05-15' where id = s_id;
    raise exception 'FAILED: moving a sub into a full quarter was accepted';
  exception when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    raise notice 'PASS: moving a sub into a full quarter is refused (%)', sqlerrm;
  end;

  raise notice 'ALL GOAL RULE CHECKS PASSED';
end;
$$;

rollback;
