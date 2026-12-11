-- Task 2.1: goals and goal updates (plan §6).
-- Business rules (one main + up to 4 subs per quarter, parent links,
-- deadlines inside the quarter) come in task 2.2.

-- Enums ---------------------------------------------------------------

create type goal_level as enum ('vision', 'year', 'quarter');

create type goal_role as enum ('main', 'sub');

create type goal_category as enum (
  'business_career',
  'money',
  'learning_skills',
  'personal_health'
);

create type goal_status as enum (
  'not_started',
  'active',
  'paused',
  'done',
  'skipped'
);

create type goal_progress_type as enum ('tasks', 'number');

-- goals ---------------------------------------------------------------

create table goals (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  level           goal_level not null,
  role            goal_role,                    -- quarter goals only
  category        goal_category not null,
  title           text not null,
  why             text,
  next_action     text,
  status          goal_status not null default 'not_started',
  target_year     int,                          -- vision only
  year            int,                          -- year and quarter goals
  quarter         int check (quarter between 1 and 4),
  deadline        date,                         -- required for quarter goals (task 2.2)
  -- Cannot be deleted while it still has children. The app asks what to do first (spec F5).
  parent_id       uuid references goals (id) on delete restrict,
  progress_type   goal_progress_type not null default 'tasks',
  unit            text,                         -- number goals
  start_value     numeric,                      -- number goals
  target_value    numeric,                      -- number goals
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index goals_user_id_idx on goals (user_id);
create index goals_parent_id_idx on goals (parent_id);

-- goal_updates (history for number goals) -----------------------------

create table goal_updates (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  goal_id     uuid not null references goals (id) on delete cascade,
  value       numeric not null,
  recorded_on date not null default current_date,
  note        text,
  created_at  timestamptz not null default now()
);

create index goal_updates_goal_id_idx on goal_updates (goal_id);
create index goal_updates_user_id_idx on goal_updates (user_id);

-- Row Level Security ---------------------------------------------------
-- Each user sees and changes only their own rows.

alter table goals enable row level security;
alter table goal_updates enable row level security;

create policy "goals: owner only"
  on goals
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- An update must belong to the user AND point at a goal that user owns.
-- Without the second part, another user could add an update to your goal.
create policy "goal_updates: owner only"
  on goal_updates
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from goals g
      where g.id = goal_updates.goal_id
        and g.user_id = auth.uid()
    )
  );

-- Grants ---------------------------------------------------------------
-- Supabase does not grant API access to new tables automatically
-- (see plan §6), so grant it explicitly. Logged-out visitors get nothing.

revoke all on goals from anon;
revoke all on goal_updates from anon;

grant select, insert, update, delete on goals to authenticated;
grant select, insert, update, delete on goal_updates to authenticated;
