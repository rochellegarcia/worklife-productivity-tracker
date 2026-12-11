# WorkLife Productivity Tracker — Technical Plan (v1)

> Status: **Approved** (2026-12-11) · Based on: `spec.md` (approved 2026-12-11)
> Phase: Plan (how). Every decision here traces back to a spec requirement. If the plan and the spec disagree, the spec wins.

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | One project holds both the UI and the server code. The server part is needed: Asana OAuth and Asana calls must keep secrets off the browser (spec F2). Deploys to Vercel with zero config. Most-used React framework, good for the portfolio. |
| Styling | **Tailwind CSS + shadcn/ui** | Neutral, clean components we own as code (spec: neutral design, accessibility). Easy to restyle later. |
| Database + login | **Supabase** (Postgres, Auth, Row Level Security) | Free tier, real SQL (close to the MySQL she knows), per-user security rules built in (spec: privacy, multi-user-ready). |
| Hosting | **Vercel (Hobby)** | Free for personal, non-commercial use. |
| Asana | **Asana REST API with OAuth 2.0** | Free API access. Token exchange done on the server. |
| Tests | **Vitest** (logic) + **Playwright** (a few key flows) | Progress maths and link rules are the riskiest logic; they get unit tests. |
| Code quality | ESLint, Prettier, TypeScript strict | Readable repo for portfolio viewers. |

Versions: use the current stable version of each at project start and pin them in `package.json`.

## 2. Architecture

```
Browser (React UI)
   │  only talks to our own server; never sees Asana tokens
   ▼
Next.js server on Vercel (server actions + route handlers)
   ├── Supabase (Postgres + Auth) ── goals, links, rules, cached Asana data, encrypted tokens
   └── Asana API ────────────────── projects, tasks, subtasks (read-only in v1)
```

- **Demo mode** runs entirely in the browser with built-in sample data. It never calls the server's Asana or database code (spec F1).
- **Real mode** requires login. Every server action checks the session first.

## 3. Authentication and owner lock (spec F1)

- Supabase Auth with **email and password**. One owner account, created once in the Supabase dashboard.
- Public sign-ups are **disabled** in Supabase settings.
- An `OWNER_EMAIL` environment variable lists who may use the app. The server rejects any other session. Nothing personal is in the code (spec F7).
- Because every table has `user_id` + RLS, opening sign-ups later means removing the owner check, not redesigning the database (spec: multi-user-ready).

## 4. Asana connection (spec F2)

1. **Connect Asana** → server redirects to Asana's authorize URL with a random `state` value (stored in an HTTP-only cookie) to block forged callbacks.
2. Asana redirects back to `/api/asana/callback` → server checks `state`, exchanges the code for tokens using `ASANA_CLIENT_SECRET`.
3. Tokens are **encrypted** (AES-GCM, key in `TOKEN_ENCRYPTION_KEY`) and stored in `asana_connections`. Only server code can read that table.
4. Before each Asana call, the server refreshes the access token if it is about to expire. If refresh fails → status `needs_reconnect` → UI shows "Reconnect Asana".
5. **Disconnect** deletes the stored tokens.

## 5. Asana sync and caching (spec F3, F6, performance)

The app shows **cached** Asana data from Supabase first, then refreshes in the background.

**Sync steps** (one server function, `syncAsana(userId)`):
1. Get the workspace's projects.
2. For each project, get its tasks with `opt_fields` = name, completed, completed_at, due_on, permalink_url, memberships.section, parent, **num_subtasks**.
   - Open tasks: `completed_since=now`.
   - Completed tasks: only those still referenced by a link or rule, or completed in the last 90 days (keeps the link picker useful without fetching years of history on every sync).
3. **Subtasks:** for every task with `num_subtasks > 0`, fetch its subtasks, and repeat for their subtasks (up to 3 levels deep). Only tasks that have subtasks cost an extra call.
4. Upsert everything into `asana_projects` and `asana_tasks`; mark tasks not returned anymore as `removed`.

**Asana OAuth scopes:** read-only only — workspaces read, projects read, tasks read, users read. No OpenID/email/profile scopes (login is through Supabase, not Asana). There is no separate sections scope: section names come from each task's `memberships.section`, and the list of sections offered for section rules is built from the cached tasks (a section with no tasks won't appear yet). Don't call the sections endpoint.

**When it runs:** on page load if the last sync is older than 5 minutes, and on the **Refresh** button. One sync at a time per user (a lock row prevents overlaps).

**Rate limits:** Asana's free plan allows about 150 requests per minute. A full sync for 6 projects is well under that. The sync backs off and retries on HTTP 429.

**Older completed tasks** (spec: link picker shows older completed tasks): the picker can "Search all completed tasks in this project", which fetches on demand instead of on every sync.

## 6. Data model (Supabase / Postgres)

Every table has `user_id uuid references auth.users` and an RLS policy `user_id = auth.uid()`.

```
goals
  id, user_id,
  level            enum('vision','year','quarter')
  role             enum('main','sub')         -- quarter goals only
  category         enum('business_career','money','learning_skills','personal_health')
  title, why, next_action,
  status           enum('not_started','active','paused','done','skipped')
  target_year      int     -- vision
  year             int     -- year + quarter goals
  quarter          int 1–4 -- quarter goals
  deadline         date    -- required for all quarter goals; must fall within the quarter
  parent_id        → goals.id   -- quarter → year (required), year → vision (optional)
  progress_type    enum('tasks','number')
  unit, start_value, target_value   -- number goals
  created_at, updated_at

goal_updates          -- history for number goals
  id, user_id, goal_id, value, recorded_on, note

link_rules            -- auto-link rules
  id, user_id, goal_id (quarter goal only),
  kind  enum('parent_task','section','project'),
  asana_gid, label

task_links            -- manual links and manual "unlink from rule"
  id, user_id, task_gid, goal_id (null = excluded), created_at
  unique (user_id, task_gid)

asana_connections     -- server-only
  user_id (pk), asana_user_gid, asana_user_name, workspace_gid,
  access_token_enc, refresh_token_enc, expires_at, status, last_synced_at

asana_projects        -- cache
  user_id, gid, name, color, archived, synced_at

asana_tasks           -- cache
  user_id, gid, project_gid, section_gid, section_name, parent_gid,
  name, completed, completed_at, due_on, permalink_url, removed, synced_at

personal_tasks       -- tasks not in Asana (spec F8); owner-only, never sent to Asana
  id, user_id, title,
  category   enum('business_career','money','learning_skills','personal_health')
  due_on     date null
  done       boolean default false
  goal_id    → goals.id null   -- quarter goals only
  created_at, updated_at
```

**Rules enforced in the database** (so they hold no matter which screen saves):
- At most **one main** quarter goal per user + year + quarter (partial unique index).
- At most **4 sub** goals per user + year + quarter (trigger).
- Quarter goals must have a `parent_id` pointing to a **year** goal; every quarter goal must have a `deadline` inside its quarter (check constraints + trigger).
- `link_rules`, `task_links` and `personal_tasks.goal_id` may only point to **quarter** goals (trigger).

All of this is created by SQL migration files in `supabase/migrations/`, so a self-hoster runs one command (spec F7).

**Supabase project settings (Data access):** Data API **on**; "Grant API access to new tables automatically" **off**; "Enable RLS on new tables automatically" **on**. Because grants are not automatic, every migration that creates a table must also contain the explicit `GRANT` statements the app needs (for example to the `authenticated` role), and server-only tables such as `asana_connections` get no grants to `anon` or `authenticated`. This keeps access rules in code, not in dashboard settings.

## 7. Core logic (pure functions, unit-tested)

Lives in `lib/core/`, with no database or network code, so it is easy to test and reuse in demo mode.

- **`resolveGoalForTask(task, rules, manualLinks)`** → which goal a task counts toward, and why. Order: manual link (or manual exclude) → parent task rule (walking up the parent chain) → section rule → project rule → none.
- **`taskProgress(goal)`** → completed ÷ total of tasks resolved to that goal, excluding `removed` tasks; `null` when there are none ("No tasks linked yet").
- **`numberProgress(start, target, current)`** → `(current − start) ÷ (target − start)`, clamped 0–100%. Works for going down (weight) and up (savings).
- **`rollUpProgress(goal, children)`** → own number progress if the goal is number-based; otherwise the average % of direct children that have a progress value.
- **`goalRisk(goal, today)`** → at risk if deadline ≤ 14 days away and progress < 75%, or any resolved task is overdue. Used for Main (prominent warning) and Sub goals (small badge).
- **`quarterRoom(goals, year, quarter)`** → whether a new main/sub goal fits (used to show a friendly message before the database refuses).

## 8. Screens

| Route | Screen | Spec |
|---|---|---|
| `/` | Landing: Log in · Try demo | F1 |
| `/login` | Email and password form | F1 |
| `/demo/...` | Same screens as below, sample data | F1 |
| `/planner` | Tasks Goals Overview: year and quarter switch, Main + Sub goals, Today / This week tasks, add and edit personal tasks | F9, F8, F6 |
| `/planner/goals` | Goals Tracker: vision and year goals, add, edit and delete goals (year view) | F4, F5 |
| `/planner/calendar` | Calendar: placeholder in v1 | F9 |
| `/planner/progress` | Progress Assessment: placeholder in v1 | F9 |
| `/planner/[year]/q[n]` | Not a separate page: the overview shows the chosen quarter (task 5.4 is covered there) | F5 |
| `/goals/[id]` | Goal detail: fields, progress, linked tasks, rules, number history | F5, F6 |
| `/tasks` | Unified task view: filters, search, grouped by project, subtasks nested | F3 |
| `/settings` | Asana connection, link rules list | F2, F6 |

Layout: laptop-first with a left sidebar; on phones it becomes a top bar + menu.

## 9. Project structure

```
app/                 routes (see §8); server actions next to the pages that use them
components/          UI pieces (shadcn/ui-based)
lib/core/            pure logic (§7) + tests
lib/asana/           OAuth, API client, sync
lib/supabase/        server and browser clients
lib/demo/            sample data for demo mode
supabase/migrations/ SQL: tables, RLS, constraints, triggers
docs/                spec.md, plan.md, tasks.md
CLAUDE.md            instructions for AI coding tools: read docs/ first, follow tasks.md
.env.example         every setting, no real values
LICENSE              Functional Source License
README.md            what, why, stack, setup guide, license in plain words
```

## 10. Environment variables (`.env.example`)

| Name | Used for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public key (safe in browser; RLS protects data) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only, for the token table and sync |
| `OWNER_EMAIL` | Who may log in |
| `ASANA_CLIENT_ID` / `ASANA_CLIENT_SECRET` | Asana OAuth app |
| `ASANA_REDIRECT_URI` | e.g. `https://<your-app>.vercel.app/api/asana/callback` |
| `TOKEN_ENCRYPTION_KEY` | Encrypts Asana tokens at rest |
| `APP_URL` | Public URL of the deployment |

## 11. Testing and checks

- **Unit tests (Vitest)** for every function in §7, including edge cases: weight going down, no linked tasks, removed tasks, overlapping rules, 5th sub goal.
- **Database tests:** SQL checks that RLS blocks another user's rows and that the main/sub limits hold.
- **End-to-end (Playwright):** demo mode loads without login; logged-out user can't open `/planner`; create a quarter goal and see the 1 + 4 limit message.
- Each task in `tasks.md` is done only when its acceptance criteria from the spec pass.

## 12. Decision log

| # | Decision | Alternatives | Why this one |
|---|---|---|---|
| D1 | Next.js | Vite + React with Supabase Edge Functions | One codebase for UI and server; secrets stay on Vercel's server. |
| D2 | Cache Asana data in Supabase | Call Asana on every page load | Faster pages, fewer API calls, link picker and progress work from one place. |
| D3 | Rules enforced in the database | Only in the UI | Limits hold everywhere, including future screens and other users. |
| D4 | Email and password login (changed from magic link) | Magic link, Google login | Magic link needed working email redirects and hit the free email limit while testing. A password is simpler and still owner-locked. Google login can come with open sign-ups. |
| D5 | Encrypt Asana tokens ourselves | Store plain in a server-only table | Defense in depth if the database is ever exposed. |
| D6 | Demo data built into the app | Demo account in the database | Demo can never touch real data; works with no setup. |
| D7 | Personal tasks stored in the app's database | Keep them in Asana; a separate task app | Asana is for work, and Asana is read-only in v1. Personal items (finance checks, workouts) need a place the app can edit without changing Asana. |

## 13. Risks

| Risk | Plan |
|---|---|
| Many subtasks → many API calls | Only fetch subtasks where `num_subtasks > 0`; cap depth at 3; sync at most every 5 minutes. |
| Supabase free project pauses after a week unused | Daily use keeps it awake; README tells self-hosters. |
| Asana token refresh fails | Clear "Reconnect Asana" state; cached data stays visible, marked as stale. |
| Scope creep | Anything not in `spec.md` goes to "Later" in the spec before it is built. |
