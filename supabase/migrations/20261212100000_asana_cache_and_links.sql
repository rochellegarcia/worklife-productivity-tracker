-- Task 2.3: Asana cache, connections, links and rules (plan §6, spec F2, F3, F6).
-- Asana is read-only in v1. The cache tables are written only by the server
-- sync (service role key), so the browser can read them but never write them.

-- Enums ---------------------------------------------------------------

create type asana_rule_kind as enum ('parent_task', 'section', 'project');

-- asana_connections (server-only) --------------------------------------
-- Holds encrypted tokens. No grants and no policies: only the server, using
-- the service role key, can read or write this table.

create table asana_connections (
  user_id           uuid primary key references auth.users (id) on delete cascade,
  asana_user_gid    text,
  asana_user_name   text,
  workspace_gid     text,
  access_token_enc  text,
  refresh_token_enc text,
  expires_at        timestamptz,
  status            text not null default 'connected'
                      check (status in ('connected', 'reconnect_needed', 'disconnected')),
  last_synced_at    timestamptz
);

-- asana_projects (cache) -----------------------------------------------

create table asana_projects (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references auth.users (id) on delete cascade,
  gid       text not null,
  name      text not null,
  color     text,
  archived  boolean not null default false,
  synced_at timestamptz not null default now(),
  unique (user_id, gid)
);

-- asana_tasks (cache) ---------------------------------------------------
-- removed = true when the task disappeared from Asana (flagged by sync, task 6.2).

create table asana_tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  gid           text not null,
  project_gid   text,
  section_gid   text,
  section_name  text,
  parent_gid    text,
  name          text not null,
  completed     boolean not null default false,
  completed_at  timestamptz,
  due_on        date,
  permalink_url text,
  removed       boolean not null default false,
  synced_at     timestamptz not null default now(),
  unique (user_id, gid)
);

-- Goal link rules -------------------------------------------------------
-- A manual link (or manual exclude when goal_id is null) for one Asana task.

create table task_links (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  task_gid   text not null,
  goal_id    uuid references goals (id) on delete cascade,  -- null = excluded
  created_at timestamptz not null default now(),
  unique (user_id, task_gid)
);

-- Auto-link rules: a parent task, a section or a whole project goes to one goal.
create table link_rules (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  goal_id    uuid not null references goals (id) on delete cascade,
  kind       asana_rule_kind not null,
  asana_gid  text not null,
  label      text,
  created_at timestamptz not null default now()
);

create index link_rules_user_id_idx on link_rules (user_id);
create index link_rules_goal_id_idx on link_rules (goal_id);
create index task_links_goal_id_idx on task_links (goal_id);

-- Only quarter goals may be linked (plan §6) ----------------------------
-- A null goal_id is allowed (manual exclude). Any other goal must be a quarter
-- goal. Goals of other users are invisible here (RLS), so they also fail.

create or replace function check_linked_goal_is_quarter()
returns trigger
language plpgsql
as $$
declare
  goal_lvl goal_level;
begin
  if new.goal_id is null then
    return new;
  end if;

  select level into goal_lvl
  from goals
  where id = new.goal_id;

  if goal_lvl is distinct from 'quarter' then
    raise exception 'links and rules can only point to a quarter goal';
  end if;

  return new;
end;
$$;

create trigger task_links_quarter_only
  before insert or update on task_links
  for each row
  execute function check_linked_goal_is_quarter();

create trigger link_rules_quarter_only
  before insert or update on link_rules
  for each row
  execute function check_linked_goal_is_quarter();

-- Row Level Security ---------------------------------------------------

alter table asana_connections enable row level security;
alter table asana_projects enable row level security;
alter table asana_tasks enable row level security;
alter table task_links enable row level security;
alter table link_rules enable row level security;

-- Cache tables: users can read their own rows. No write policy, so only the
-- service role (sync) can change them.
create policy "asana_projects: owner can read"
  on asana_projects
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "asana_tasks: owner can read"
  on asana_tasks
  for select
  to authenticated
  using (user_id = auth.uid());

-- Links and rules: the user must own the row AND the goal it points to.
create policy "task_links: owner only"
  on task_links
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (
      goal_id is null
      or exists (
        select 1 from goals g
        where g.id = task_links.goal_id
          and g.user_id = auth.uid()
      )
    )
  );

create policy "link_rules: owner only"
  on link_rules
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from goals g
      where g.id = link_rules.goal_id
        and g.user_id = auth.uid()
    )
  );

-- Grants ---------------------------------------------------------------
-- Explicit, because Supabase does not grant API access to new tables (plan §6).
-- asana_connections gets nothing for anon or authenticated.

revoke all on asana_connections from anon, authenticated;
revoke all on asana_projects from anon;
revoke all on asana_tasks from anon;
revoke all on task_links from anon;
revoke all on link_rules from anon;

grant select on asana_projects to authenticated;
grant select on asana_tasks to authenticated;
grant select, insert, update, delete on task_links to authenticated;
grant select, insert, update, delete on link_rules to authenticated;
