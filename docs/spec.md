# WorkLife Productivity Tracker — Spec (v1)

> Status: **Approved** (2026-12-11) · Owner: Rochelle · Last updated: 2026-12-11
> Phase: Spec (what & why). Technical decisions belong in `plan.md`, not here.

## 1. Summary

WorkLife Productivity Tracker is a personal goal and task tracker. It brings every open task from all of my Asana projects into one view, and lets me plan my goals from long-term vision down to yearly and quarterly goals (2027 and the years after). Goals are linked to specific Asana tasks, so progress is measured by real work done.

It is also a public portfolio project: visitors can explore it in a **demo mode** with sample data, while my real data stays private behind a login.

The code is public and free to use under the **Functional Source License (FSL)**. Anyone can **self-host** their own copy from the GitHub repo, with their own Supabase, Asana app and Vercel account. The license does not allow others to sell it as a competing product or hosted service. A paid hosted version for VAs and freelancers may come later, only after the app is validated.

## 2. Problem

- My tasks live in 6 Asana projects (one per client/brand). I don't assign tasks to myself, so Asana's "My Tasks" is empty and I have to open each project one by one.
- My goals (business, money, learning, personal) and my multi-year plans are not connected to the daily tasks that move them forward.

## 3. Users

| User | What they can do |
|---|---|
| **Owner (me)** | Logs in, connects Asana, sees real tasks, creates and edits goals. |
| **Demo visitor** | Opens the public site, clicks "Try demo", explores the app with sample data. Cannot see my data and cannot reach Asana. |
| **Self-hoster** | Forks or clones the repo and runs their own private copy, with their own accounts and data. Never touches my data. |

## 4. Scope

### In v1
1. Login (owner) and demo mode (visitors)
2. Connect Asana with OAuth
3. Unified task view — all Asana tasks in one place (read-only)
4. Planner: Vision → Year → Quarter goals
5. Goals tracker with categories and status
6. Link specific Asana tasks to a goal; progress = linked tasks completed
7. Self-hostable: anyone can run their own copy from the repo
8. Personal tasks: add, edit and delete tasks that are not in Asana (finances, workouts, errands)
9. Tasks Goals Overview as the main dashboard, with the menu (Calendar and Progress Assessment are placeholders in v1)

### Later (not in v1)
- **v1.1 — Clockify (time invested per task):** the only thing taken from Clockify is **how much time I spent on each task**.
  - Matching is by **task name**, not by Clockify project or client: a Clockify time entry's description (the words I type when I track time) is matched to the Asana task or subtask with the same name.
  - Matching ignores letter case, extra spaces and punctuation (e.g. "Build job tracker board" = "build job tracker board.").
  - Time entries that match no task, or match more than one task with the same name, go to an **Unmatched time** list where I pick the right task once; the app remembers that choice for future entries with the same description.
  - Each task shows its total time invested; a goal shows the total time of all tasks resolved to it (subtasks included), rolling up to year goals and visions.
  - Must respect the Clockify free-plan limit (30 API requests per hour per workspace), so time entries are synced periodically and cached, never fetched live on every page load.
- **v1.2 — Asana actions:** tick tasks as done, create tasks, edit due dates from the app.
- **Later — AI goal suggestions:** suggest a goal for an unlinked task from its name (suggestion only, never automatic; needs a paid AI API).
- **v2 — Work diary and weekly schedule (time blocks).**
- **Later (after v1) — Claude connector (MCP server), read-only:** lets Claude and Claude Duet read the tracker, so the morning brief can include goals, not just Asana tasks. Example questions it must answer: "What is my main goal this quarter and is it on track?", "Which sub goals are at risk?", "How much time have I spent on Matchly this month?" (after Clockify v1.1).
  - Read-only: it can list goals, quarter progress, at-risk goals, linked tasks and time invested; it cannot create, change or delete anything.
  - Requires login: only the owner's own data, through a secure sign-in (OAuth), never a shared secret in a URL.
  - Added to Claude as a custom connector; self-hosters can do the same with their own copy.
- **Maybe later — Hosted version for VAs and freelancers:** open sign-up, payments, Asana app distribution to other workspaces. Only if there is real demand.

## 5. Features and acceptance criteria

### F1. Login and demo mode
- **As the owner**, I log in so that only I can see my real goals and tasks.
- **As a visitor**, I can try the app with sample data so I can see what it does.

Acceptance criteria
- [ ] The landing page shows two options: **Log in** and **Try demo**.
- [ ] Only the owner's account can log in to real data. Other sign-ups are not possible.
- [ ] The owner is set by configuration (e.g. an owner email in an environment variable), never written into the code.
- [ ] Demo mode shows sample goals and sample tasks, clearly labelled "Demo data".
- [ ] In demo mode, nothing is saved permanently and no call is made to Asana or the database's real data.
- [ ] Logging out returns to the landing page.

### F2. Connect Asana
- **As the owner**, I connect my Asana account once so the app can read my tasks.

Acceptance criteria
- [ ] A **Connect Asana** button starts Asana's OAuth flow.
- [ ] After approval, the app shows "Connected as {name}" and a **Disconnect** button.
- [ ] Tokens are never exposed in the browser or committed to the code repository.
- [ ] If the connection expires or is revoked, the app shows a clear "Reconnect Asana" message instead of an empty list.

### F3. Unified task view (read-only)
- **As the owner**, I see all my open Asana tasks from every project in one list, so I don't have to open each project.

Acceptance criteria
- [ ] Shows open tasks (not completed in Asana) from **all** my Asana projects, **including tasks with no assignee**. Done tasks are not in this list. They are still available in the link picker (F6) and count toward goal progress.
- [ ] **Subtasks are tasks too.** Subtasks (and their own subtasks) are detected, shown under their parent task (expandable), and included in filters, counts, search and progress.
- [ ] Tasks are grouped by project, each project with its own colour.
- [ ] Each task shows: name, project, section (if any), due date.
- [ ] Filters: **All open · Overdue · Today · Next 7 days · No due date**, each with a count.
- [ ] Search box filters tasks by name.
- [ ] Sorted by due date (overdue first, no-date last).
- [ ] Each task has an **Open in Asana** link.
- [ ] Shows when the list was last refreshed and has a **Refresh** button.
- [ ] Each task shows the goal it is linked to, if any.

### F4. Planner: Vision → Year → Quarter
- **As the owner**, I plan from my long-term vision down to quarters, so I can see how this quarter's work connects to the bigger picture.

Acceptance criteria
- [ ] Three levels:
  - **Vision** — long-term, per category, with a target year (e.g. "by 2030"). The target year can be changed later.
  - **Year goal** — belongs to a year (2027, 2028, …), may link up to a Vision.
  - **Quarter goal** — belongs to a quarter (e.g. Q1 2027). Either the quarter's **Main goal** or one of its **Sub goals**. Every quarter goal, Main or Sub, must link up to a Year goal (e.g. Year 2027 "Lose 10 kg" → Q1 "Lose 1 kg per month").
- [ ] **Vision and Year goals are planning-only:** I add, edit and delete them; tasks are never linked to them directly. Their progress comes only from the goals under them.
- [ ] **Main and Sub goals are where day-to-day work happens:** tasks link to them and their progress comes from those tasks.
- [ ] When I create a quarter goal, the app **suggests the Year goal** it supports, matching year and category. If exactly one matches, it is selected for me; if several match, I pick from a short list; I can always change it.
- [ ] I can switch the year being viewed (2027, 2028, 2029, …) and add future years.
- [ ] A year view shows its year goals, and under each one, its quarter goals by Q1–Q4.
- [ ] A tree/outline view shows Vision → Year → Quarter for a category.

### F5. Goals tracker
- **As the owner**, I create and manage goals with enough detail to stay focused.

Acceptance criteria
- [ ] Goal fields: title (required), level (Vision / Year / Quarter), category, period (year or quarter), parent goal, status, why it matters, next action, **progress type** (Tasks or Number).
- [ ] Categories: **Business & Career · Money · Learning & Skills · Personal & Health**.
- [ ] Statuses: **Not started · Active · Paused · Done**, plus **Skipped** for sub goals.

**Quarter focus rule (1 main + up to 4 sub goals)**
- [ ] Each quarter has **exactly one Main goal** (my top priority) and **up to 4 Sub goals** (smaller goals, any category).
- [ ] The app blocks adding a second Main goal or a fifth Sub goal in the same quarter, with a clear message (e.g. "Q1 2027 already has a main goal").
- [ ] **Every quarter goal has a deadline**, Main and Sub. A new goal's deadline defaults to the last day of its quarter and can be changed (it must fall within that quarter).
- [ ] The **Main goal** is shown first and highlighted everywhere (larger card, "Main goal" label). Sub goals show their deadline too, but in a quieter style.
- [ ] Any quarter goal shows an "At risk" warning when its deadline is within 14 days and it is under 75% done, or any of its linked tasks is overdue. For the Main goal the warning is prominent; for Sub goals it is a small badge.
- [ ] Moving a Sub goal to the next quarter also moves its deadline into that quarter (defaulting to the new quarter's last day).
- [ ] A Sub goal can be marked **Skipped** or **moved to the next quarter** (keeping its linked tasks), as long as that quarter has room.
- [ ] I can swap which goal is Main (the old Main becomes a Sub goal if there is room).
- [ ] I can create, edit and delete goals. Deleting a goal with child goals asks what to do with the children first.
- [ ] Filter goals by category, status and year.

### F6. Link tasks to goals and measure progress
- **As the owner**, I connect Asana tasks to goals — mostly automatically through rules — so the goal's progress reflects real work without linking every task by hand.

Acceptance criteria

**Auto-link rules**
- [ ] **Parent task rule:** linking a parent task to a goal automatically links all its subtasks, including subtasks added later.
- [ ] **Section / project rule:** I can set "all tasks in this Asana section (or project) → this goal". New tasks there are linked automatically.
- [ ] When rules overlap, the most specific wins: manual link → parent task rule → section rule → project rule.
- [ ] Each task shows whether its link is manual or from a rule (and which rule).
- [ ] I can override any automatic link by hand, or unlink a task from a rule.
- [ ] I can view, edit and delete my rules in one place.

**Manual links**
- [ ] From a goal, **Link tasks** opens a searchable picker of my Asana tasks and subtasks, open and completed, including older completed tasks.
- [ ] From the task view, **Link to goal** links a task to a quarter goal (Main or Sub). Tasks cannot be linked to Year goals or Visions.
- [ ] Auto-link rules also point only to quarter goals.
- [ ] A task can be linked to one goal at a time.

**Progress — two types, chosen per goal**
- [ ] **Task-based** (e.g. "Launch Matchly"): progress = completed linked tasks ÷ total linked tasks (subtasks included), shown as a bar and "3 of 8 tasks". A goal with no linked tasks shows "No tasks linked yet" instead of 0%.
- [ ] **Number-based** (e.g. "Lose 10 kg", "Save ₱50,000", "3 retainer clients"): the goal has a unit, a start value, a target value and a current value. Progress = how far current has moved from start toward target, shown as a bar and e.g. "68.5 kg → 67 kg · 50%". Works whether the number should go up (savings) or down (weight).
- [ ] For a number-based goal, I update the current value with a quick **Log update** (value + date). Each update is kept, so I can see a simple history.
- [ ] A number-based goal can still have linked tasks (shown as a list), but they don't change its progress %.
- [ ] Progress rolls up: a Year goal or Vision **without its own number** shows the average progress % of the goals directly under it. A Year goal or Vision **with its own number** shows its own number-based progress, and the goals under it are listed beside it.
- [ ] If a linked task is deleted in Asana, it is shown as "Removed from Asana" and left out of the count.

### F7. Self-hosting
- **As someone who wants to use the app**, I can set up my own copy from the GitHub repo, so I get the app without sharing my data with anyone.

Acceptance criteria
- [ ] Nothing personal is hard-coded: no names, emails, project IDs, keys or URLs of the original owner in the code.
- [ ] A `.env.example` file lists every setting needed, with descriptions and no real values.
- [ ] The README has a step-by-step setup guide: create a Supabase project and run the database setup, create an Asana OAuth app, set environment variables, deploy to Vercel.
- [ ] The database setup (tables and security rules) can be created from files in the repo, without manual clicking.
- [ ] A fresh copy with no data starts cleanly, with helpful empty states.
- [ ] The repo has a `LICENSE` file with the Functional Source License (FSL), and the README explains it in plain words: free to use and self-host; not allowed to sell as a competing product or service.

### F8. Personal tasks (not in Asana)
- **As the owner**, I add, edit and delete tasks that are not work tasks and are not in Asana, such as a finance check or a workout, so my day view is complete.

Acceptance criteria
- [ ] A personal task has a name (required), an optional due date, a category (Business & Career · Money · Learning & Skills · Personal & Health), and an optional link to a quarter goal.
- [ ] I add, edit and delete personal tasks from Tasks Goals Overview (F9). Deleting asks for confirmation first.
- [ ] Personal tasks show in Today and This week next to Asana tasks, labelled "Personal".
- [ ] A personal task linked to a quarter goal counts toward that goal's progress, the same as a linked Asana task.
- [ ] Personal tasks are stored in the app's own database, protected per user (row-level security). They are never sent to Asana.
- [ ] Asana tasks still cannot be edited in this app (read-only in v1).
- [ ] In demo mode, personal tasks are sample data only; adding one saves nothing.

### F9. Tasks Goals Overview and menu
- **As the owner**, I open the app and see this quarter's Main goal, its Sub goals, and what is due today or this week.

Acceptance criteria
- [ ] Menu (sidebar on laptop, top bar and menu on phone): **Tasks Goals Overview · Calendar · Goals Tracker · Progress Assessment · Settings**. Tasks Goals Overview is the first item and opens by default.
- [ ] Tasks Goals Overview shows the chosen quarter's Main goal as a highlighted banner, then up to 4 Sub goal cards. I can switch year and quarter.
- [ ] Today and This week show only open tasks. Done tasks never appear there.
- [ ] Below them, a task area with two wide buttons: **Today** and **This week**.
- [ ] **Today** shows one wide box with today's date and the tasks due today.
- [ ] **This week** shows seven day boxes, Monday to Sunday, in a row like a calendar, with today highlighted. On phones the boxes stack.
- [ ] Each task is clickable: an Asana task opens in Asana; a personal task opens for editing.
- [ ] Adding, editing and deleting goals is in **Goals Tracker**, not on the overview.
- [ ] **Calendar** and **Progress Assessment** are placeholder pages in v1. Their content will be written into this spec before they are built.
- [ ] **Settings** holds the Asana connection and link rules (F2, F6).

## 6. Non-functional requirements

- **Privacy:** my goals and tokens are only readable by my account (row-level security). Demo visitors never reach real data.
- **Multi-user-ready:** v1 has a single user, but every piece of stored data (goals, links, tokens, settings) belongs to a user and is protected per user. Opening sign-ups later must not need a database redesign.
- **Cost:** stays on free tiers (Vercel Hobby, Supabase Free, Asana free API). v1 is personal and non-commercial; moving to a paid hosted version would require paid plans and is out of scope.
- **Design:** neutral, calm, clean. **Laptop-first**, but fully usable on a phone.
- **Performance:** the task view loads cached data first, then refreshes from Asana.
- **Accessibility:** keyboard usable, readable contrast, visible focus.
- **Portfolio quality:** clear README, these spec files in the repo, readable commit history.

## 7. Open questions

None right now.

Resolved: Clockify (v1.1) matches time entries to Asana tasks by task name, so no Clockify-project-to-Asana-project mapping is needed. Vision has a target year (e.g. by 2030) and more years can be added later. Older completed tasks show in the link picker.

## 8. Definition of done (v1)

- All acceptance criteria above pass.
- Deployed on Vercel with a public URL; demo mode works for a logged-out visitor.
- README explains what the app is, the stack, and how it was built with spec-driven development.
- Someone else can follow the README to set up their own working copy.
