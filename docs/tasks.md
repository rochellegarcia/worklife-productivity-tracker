# WorkLife Productivity Tracker — Tasks (v1)

> Status: **Approved** (2026-12-11) · Based on: `spec.md` and `plan.md` (both approved 2026-12-11)
> Phase: Tasks (what's next). Each task is small enough to build and check in one sitting.

## How to use this file

1. Take the **first unchecked task**. Do one task at a time.
2. Give the AI tool the task number, e.g. *"Do task 2.3 from docs/tasks.md."* (`CLAUDE.md` tells it to read the spec and plan first.)
3. When it's done, **check it yourself** against its "Done when" list. Run the app and the tests.
4. If it passes: tick the box, commit (`git commit -m "2.3: …"`), push. If not: fix before moving on.
5. If something needs to change in the spec or plan, update those files **first**, then the code.
6. **Before every commit of AI-written code, ask yourself: "Can I explain this without AI?"** If not, have the AI walk you through it until you can. You should be able to explain 100% of the code, even if you typed only a small part of it.

Legend: 👤 = you do it by hand (accounts, settings, keys) · 🤖 = AI tool writes the code, you review · 🔍 = AI writes the code, then **walks you through it** until you can explain it yourself

---

## Milestone 0 — Accounts and setup

- [x] **0.1 👤 Create accounts and the repo**
  - GitHub repo `worklife-productivity-tracker` (public), Supabase project (free), Vercel account (Hobby).
  - Copy `docs/spec.md`, `docs/plan.md`, `docs/tasks.md` and `CLAUDE.md` into the repo.
  - Done when: repo exists with the docs committed; Supabase and Vercel dashboards open.

- [x] **0.2 👤 Create the Asana OAuth app**
  - Asana developer console → Create new app. Add redirect URLs for local (`http://localhost:3000/api/asana/callback`) and production (added in 7.2).
  - Save the client ID and secret in a password manager. Never paste them into the code or chat.
  - Done when: you have a client ID and secret.

## Milestone 1 — Skeleton that deploys

- [x] **1.1 🤖 Create the Next.js project** — Plan §1, §9
  - Next.js (App Router) + TypeScript strict, Tailwind, shadcn/ui, ESLint, Prettier, Vitest.
  - Folder structure from plan §9 (empty folders get a short README).
  - Done when: `npm run dev` shows a placeholder home page; `npm run lint` and `npm test` pass.

- [x] **1.2 🤖 Add `.env.example`, `LICENSE` (FSL) and a first README** — Spec F7, Plan §10
  - Done when: `.env.example` lists every variable in plan §10 with a description and no values; README has the app's one-line summary and "setup guide coming".

- [x] **1.3 👤🤖 Deploy the skeleton to Vercel**
  - Connect the GitHub repo in Vercel. Every push to `main` deploys.
  - Done when: the placeholder page loads at your `*.vercel.app` URL.

## Milestone 2 — Database

- [x] **2.1 🤖 Migration: goals and goal_updates** — Plan §6
  - Enums, tables, `user_id`, RLS policies.
  - Done when: migration runs on a fresh Supabase project with one command; RLS is on for both tables.

- [x] **2.2 🤖 Migration: goal rules in the database** — Spec F5, Plan §6
  - One main per quarter (unique index), max 4 sub (trigger), quarter goals need a year-goal parent, deadline required and inside the quarter.
  - Done when: SQL tests show each rule refusing bad data (2nd main, 5th sub, no parent, deadline outside quarter).

- [x] **2.3 🤖 Migration: Asana cache, connections, links and rules** — Plan §6
  - `asana_connections`, `asana_projects`, `asana_tasks`, `task_links`, `link_rules`, with RLS. Links/rules may only point to quarter goals.
  - Done when: migration runs cleanly; a SQL test shows user A cannot read user B's rows in any table.

- [x] **2.4 🤖 Generate TypeScript types from the database**
  - Done when: `lib/supabase/types.ts` exists and the app compiles using it.

- [x] **2.5 🤖 Migration: personal tasks** — Spec F8, Plan §6
  - `personal_tasks` table as in plan §6, with RLS, explicit grants to `authenticated`, and a trigger that allows `goal_id` only on quarter goals.
  - Done when: migration runs cleanly; a SQL test shows user A cannot read or change user B's personal tasks, and a personal task linked to a year goal is refused.

## Milestone 3 — Core logic (no UI yet) — 🔍 understand this one deeply

This is the heart of the app and the part most likely to come up in interviews. The AI writes it, but each task is only done when you can explain the function and its tests in your own words, without looking at the AI's explanation. (Optional later: rewrite one function yourself from scratch as practice.)


- [ ] **3.1 🔍 `numberProgress` + tests** — Spec F6, Plan §7
  - Done when: tests pass for going up (savings), going down (weight), past target (capped 100%), before start (0%), start = target.

- [ ] **3.2 🔍 `resolveGoalForTask` + tests** — Spec F6 auto-link rules
  - Done when: tests pass for manual link, manual exclude, parent rule (including grandchild subtasks), section rule, project rule, overlap priority, no match.

- [ ] **3.3 🔍 `taskProgress` and `rollUpProgress` + tests** — Spec F6 progress
  - Done when: tests pass for no linked tasks (null), removed tasks ignored, subtasks counted, year goal averaging children, number-based year goal using its own numbers.

- [ ] **3.4 🔍 `goalRisk` and `quarterRoom` + tests** — Spec F5
  - Done when: tests pass for 14-day/75% rule, overdue task, room for main/sub, full quarter.

## Milestone 4 — Login and demo mode

- [ ] **4.1 🤖 Email and password login with owner lock** — Spec F1, Plan §3
  - Done when: owner logs in with email and password and lands in the app; any other email is refused; logged-out visit to `/planner` redirects to `/`; logout returns to `/`. Demo mode stays separate and needs no login.

- [ ] **4.2 🤖 Landing page** — Spec F1
  - Two buttons: Log in · Try demo. Neutral design.
  - Done when: both buttons work on laptop and phone widths.

- [x] **4.3 🤖 App shell and navigation** — Spec F9, Plan §8
  - Menu: Tasks Goals Overview (first, opens by default), Calendar, Goals Tracker, Progress Assessment, Settings. Sidebar on laptop, top bar + menu on phone. Calendar and Progress Assessment are empty placeholder pages; Settings is an empty page for now.
  - Done when: navigation works by mouse and keyboard at both widths, and all five menu items open.

- [ ] **4.4 🤖 Demo mode data and switch** — Spec F1, Plan §2
  - `lib/demo/` sample vision, year goals, quarter goals (task- and number-based), projects, tasks with subtasks. "Demo data" label always visible.
  - Done when: `/demo` shows the shell with sample data; network tab shows no Asana or database calls.

## Milestone 5 — Goals and planner

- [ ] **5.1 🤖 Create, edit, delete goals** — Spec F5
  - Form with all fields from spec F5; progress type Tasks/Number; deleting a goal with children asks what to do first.
  - Done when: each spec F5 criterion passes, including the friendly limit messages.

- [ ] **5.2 🤖 Suggest the parent year goal** — Spec F4
  - Done when: one match auto-selects; several show a short list; I can change it.

- [ ] **5.3 🤖 Year view** — Spec F4
  - Year switcher (2027, 2028, … add year), year goals with Q1–Q4 goals under each, roll-up progress.
  - Done when: spec F4 criteria pass with real data and in demo.

- [ ] **5.4 🤖 Quarter focus on Tasks Goals Overview** — Spec F9, F5, mockup from chat
  - On `/planner`, for the chosen quarter: Main goal first and highlighted; sub goals quieter; deadlines; at-risk warnings; Skip, Move to next quarter, swap Main. No separate quarter page.
  - Done when: all quarter-focus criteria in spec F5 pass on the Tasks Goals Overview, and the year and quarter switch works.

- [ ] **5.5 🤖 Vision outline view** — Spec F4
  - Done when: a category shows Vision (by 2030) → Year → Quarter as a tree with progress.

- [ ] **5.6 🤖 Number goals: Log update and history** — Spec F6
  - Done when: logging a value updates the bar; history lists each update with date.

- [ ] **5.7 🤖 Tasks Goals Overview: Today and This week** — Spec F9
  - Quarter Main banner and up to 4 Sub cards, with year and quarter switch. Then Today (one wide box with today's date) and This week (7 day boxes, Monday to Sunday, today highlighted). Tasks are clickable. Asana tasks appear after 6.2 and 6.3.
  - Done when: all spec F9 criteria pass in real mode and in demo mode; the week is Monday to Sunday even when today is a Sunday.

- [ ] **5.8 🤖 Personal tasks: add, edit, delete** — Spec F8
  - Form with name, optional due date, category, and optional quarter goal link. Personal tasks show in Today and This week, labelled "Personal". Delete asks for confirmation first.
  - Done when: all spec F8 criteria pass except goal progress, which is checked in 6.6; in demo mode nothing is saved.

## Milestone 6 — Asana

- [x] **6.1 🤖 Connect / disconnect Asana (OAuth)** — Spec F2, Plan §4
  - Done when: spec F2 criteria pass; tokens in the database are encrypted; nothing secret reaches the browser (check the network tab).

- [ ] **6.2 🤖 Sync projects, tasks and subtasks into the cache** — Spec F3, Plan §5
  - Done when: after Refresh, all 6 of your projects and their open tasks and subtasks are in `asana_tasks`; a second sync within 5 minutes is skipped; removed tasks get flagged.

- [ ] **6.3 🤖 Unified task view** — Spec F3
  - Done when: every spec F3 criterion passes (unassigned tasks shown, subtasks nested, filters with counts, search, sort, Open in Asana, last refreshed, linked goal shown).

- [ ] **6.4 🤖 Link tasks to goals (manual)** — Spec F6
  - Link picker from a goal; "Link to goal" from a task; older completed tasks searchable.
  - Done when: manual link criteria in spec F6 pass.

- [ ] **6.5 🤖 Auto-link rules** — Spec F6
  - Create parent-task / section / project rules; settings page lists them; each task shows manual vs rule; override and unlink.
  - Done when: all auto-link criteria in spec F6 pass, e.g. linking parent task "Matchly" pulls in all its subtasks.

- [ ] **6.6 🤖 Progress from Asana on goals** — Spec F6
  - Done when: goal bars show "X of Y tasks" from real Asana data, roll up to year and vision, and update after Refresh. Personal tasks linked to a quarter goal count toward it too (spec F8).

## Milestone 7 — Ship v1

- [ ] **7.1 🤖 End-to-end tests** — Plan §11
  - Done when: Playwright runs the demo, logged-out redirect, and 1 + 4 limit flows and they pass.

- [ ] **7.2 👤 Production settings**
  - Vercel environment variables; production redirect URL in the Asana app; Supabase auth URLs; sign-ups disabled.
  - Done when: login and Connect Asana work on the live URL.

- [ ] **7.3 🤖 README setup guide** — Spec F7
  - Step-by-step from zero to deployed, plus what the app is, the stack, how it was built with spec-driven development, and the license in plain words.
  - A **"How I built this"** section, written by you (AI can only fix grammar): how you used AI, which decisions you made yourself (link the decision log in `docs/plan.md`), how you made sure you understood the core logic (Milestone 3 walkthroughs), and 2–3 real examples where the AI got something wrong and how you caught it. Keep a running note of those moments while building.
  - Done when: following the README on a **fresh** Supabase + Vercel account gives a working copy (test it yourself or with a friend).

- [ ] **7.4 👤 Final check against the spec**
  - Go through every checkbox in `spec.md` on the live site.
  - Done when: all pass → tag the release `v1.0.0`. 🎉
