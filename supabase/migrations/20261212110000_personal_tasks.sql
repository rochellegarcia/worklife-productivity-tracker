-- Task 2.5: personal tasks (spec F8, plan §6).
-- Tasks that are not in Asana. Owner only. Never sent to Asana.

create table personal_tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  title       text not null check (length(trim(title)) > 0),
  category    goal_category not null,
  due_on      date,
  done        boolean not null default false,
  -- Optional. Quarter goals only (trigger below). If the goal is deleted,
  -- the task stays and is simply unlinked.
  goal_id     uuid references goals (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index personal_tasks_user_id_idx on personal_tasks (user_id);
create index personal_tasks_goal_id_idx on personal_tasks (goal_id);

-- Only quarter goals may be linked (same trigger function as task 2.3).
create trigger personal_tasks_quarter_only
  before insert or update on personal_tasks
  for each row
  execute function check_linked_goal_is_quarter();

-- Row Level Security ---------------------------------------------------
-- The row must belong to the user, and a linked goal must also be the user's.

alter table personal_tasks enable row level security;

create policy "personal_tasks: owner only"
  on personal_tasks
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (
      goal_id is null
      or exists (
        select 1 from goals g
        where g.id = personal_tasks.goal_id
          and g.user_id = auth.uid()
      )
    )
  );

-- Grants ---------------------------------------------------------------

revoke all on personal_tasks from anon;

grant select, insert, update, delete on personal_tasks to authenticated;
