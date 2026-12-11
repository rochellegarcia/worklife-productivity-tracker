-- Task 2.2: goal rules in the database (spec F5, plan §6).
-- These hold no matter which screen saves the data. The UI checks the same
-- rules to show friendlier messages.

-- Shape rules (check constraints) -------------------------------------

-- Only quarter goals have a role (main or sub).
alter table goals add constraint goals_role_only_for_quarter
  check ((level = 'quarter') = (role is not null));

alter table goals add constraint goals_vision_needs_target_year
  check (level <> 'vision' or target_year is not null);

alter table goals add constraint goals_year_needs_year
  check (level <> 'year' or year is not null);

-- Every quarter goal needs its year, quarter, deadline and a parent year goal.
alter table goals add constraint goals_quarter_fields
  check (
    level <> 'quarter'
    or (year is not null and quarter is not null
        and deadline is not null and parent_id is not null)
  );

-- One main goal per user, year and quarter ----------------------------

create unique index goals_one_main_per_quarter
  on goals (user_id, year, quarter)
  where level = 'quarter' and role = 'main';

-- Rules that need a lookup (trigger) ----------------------------------
-- Checked on insert and update, so moving a goal to another quarter
-- is checked too.

create or replace function goals_check_quarter_rules()
returns trigger
language plpgsql
as $$
declare
  q_start      date;
  q_end        date;
  parent_level goal_level;
  parent_year  int;
  other_count  int;
begin
  -- Only quarter goals have these rules.
  if new.level <> 'quarter' then
    return new;
  end if;

  -- The deadline must fall inside the quarter.
  q_start := make_date(new.year, (new.quarter - 1) * 3 + 1, 1);
  q_end := (q_start + interval '3 months' - interval '1 day')::date;
  if new.deadline < q_start or new.deadline > q_end then
    raise exception 'deadline % is outside the quarter (% to %)',
      new.deadline, q_start, q_end;
  end if;

  -- The parent must be a year goal for the same year.
  -- If the parent is missing or belongs to someone else, the lookup
  -- returns nothing (row-level security applies here too), and this fails.
  select level, year into parent_level, parent_year
  from goals
  where id = new.parent_id;

  if parent_level is distinct from 'year' or parent_year <> new.year then
    raise exception 'a quarter goal must link to a year goal for the same year';
  end if;

  if new.role = 'main' then
    if exists (
      select 1 from goals
      where user_id = new.user_id
        and level = 'quarter' and role = 'main'
        and year = new.year and quarter = new.quarter
        and id <> new.id
    ) then
      raise exception 'this quarter already has a main goal';
    end if;
  else
    -- Subs. Skipped subs count too, so at most 4 in total.
    select count(*) into other_count
    from goals
    where user_id = new.user_id
      and level = 'quarter' and role = 'sub'
      and year = new.year and quarter = new.quarter
      and id <> new.id;

    if other_count >= 4 then
      raise exception 'this quarter already has 4 sub goals';
    end if;
  end if;

  return new;
end;
$$;

create trigger goals_quarter_rules
  before insert or update on goals
  for each row
  execute function goals_check_quarter_rules();
