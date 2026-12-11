# CLAUDE.md — WorkLife Productivity Tracker

Instructions for AI coding tools working in this repo. Read this file fully before doing anything.

## This project uses spec-driven development

The docs are the source of truth, in this order:

1. `docs/spec.md` — **what** the app does and why (approved). Acceptance criteria live here.
2. `docs/plan.md` — **how** it is built: stack, architecture, data model, core logic (approved).
3. `docs/tasks.md` — **what's next**: small tasks, done in order.

If the code, the plan and the spec disagree, the spec wins, then the plan.

## How to work

- At the start of a session, read all three docs.
- Work on **one task from `docs/tasks.md` at a time**, the one I name. Do not start the next task on your own.
- Before writing code, say in a few lines how you'll do the task and which files you'll touch.
- Stay inside the task's scope. If you think something outside it is needed, stop and tell me; don't build it.
- If a task needs a change to the spec or plan, propose the doc change first and wait for my OK.
- When finished, list what you changed and how I can check each "Done when" item. Don't tick the box yourself — I do that after checking.
- **Tasks marked 🔍 in `docs/tasks.md` (Milestone 3) need a walkthrough.** After writing the code and tests, walk me through them step by step in plain words, with a small example input and output for each function. Then ask me 2–3 short questions to check I understood. The task isn't done until I can explain it.
- When you write code, explain anything non-obvious so I can explain it myself later. If I ask "why", answer plainly.
- If you notice you made a mistake earlier, say so clearly. I keep a log of AI mistakes for the README.

## Rules from the plan (never break these)

- **Secrets stay on the server.** Asana tokens, the client secret, the service-role key and the encryption key are never sent to the browser, logged, or committed.
- **Every table has `user_id` and RLS.** Never bypass RLS from browser code.
- **Nothing personal in code.** No real names, emails, project IDs or URLs. Use environment variables (`.env.example`).
- **Business rules live in the database** (1 main + up to 4 sub goals per quarter, deadlines, parent links) **and** are checked in the UI for friendly messages.
- **Core logic stays pure** in `lib/core/` with unit tests. No database or network calls there.
- **Demo mode never calls Asana or the database.**
- Asana access is **read-only** in v1.
- Database changes only through new files in `supabase/migrations/`. Never edit a migration that has already run.
- Supabase does **not** auto-grant API access to new tables, but **does** auto-enable RLS. Every migration that creates a table must add RLS policies **and** explicit `GRANT`s for the roles that need it. Server-only tables (e.g. `asana_connections`) get no grants to `anon` or `authenticated`.

## Code style

- TypeScript strict. No `any` unless explained in a comment.
- Server actions and route handlers validate input and check the session first.
- Components: small, accessible (labels, keyboard, visible focus), work at laptop and phone widths.
- UI text: sentence case, short, plain English.
- Tests: Vitest for `lib/core/`, Playwright for key flows. Run `npm run lint` and `npm test` before saying a task is done.

## Commits

- One task = one commit (or a few small ones), message starting with the task number, e.g. `3.2: resolveGoalForTask with tests`.
