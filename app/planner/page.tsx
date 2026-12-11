import { createServerSupabase } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth/owner";
import { categoryLabels, type Goal } from "@/lib/goals/types";
import { Button } from "@/components/ui/button";
import { deleteGoal } from "./actions";
import { GoalForm } from "./goal-form";

// Dashboard for the owner (spec F4, F5, F3). Shows one quarter: its Main goal
// as a banner, up to 4 Sub goals, then the task list by due date. Below that:
// the goal overview and the form to add goals. Blocking route, so the owner
// check finishes before the page is sent.
export const instant = false;

const SUB_LIMIT = 4;

const noticeText: Record<string, string> = {
  "has-children": "This goal still has goals under it. Delete those first.",
  "delete-failed": "Could not delete the goal. Try again.",
};

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
      {children}
    </h2>
  );
}

function GoalCard({ goal, main = false }: { goal: Goal; main?: boolean }) {
  return (
    <article
      className={`rounded-xl bg-card p-4 shadow-sm ${
        main ? "border-2 border-primary" : "border border-border"
      } ${goal.status === "skipped" ? "opacity-60" : ""}`}
    >
      {main && (
        <p className="mb-1 text-[11px] font-semibold tracking-widest text-primary uppercase">
          Main goal
        </p>
      )}
      <h4 className={main ? "text-lg font-semibold" : "font-medium"}>
        {goal.title}
      </h4>
      <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
        <span className="rounded-full bg-muted px-2 py-0.5">
          {categoryLabels[goal.category]}
        </span>
        {goal.deadline && (
          <span className="rounded-full bg-muted px-2 py-0.5">
            Due {goal.deadline}
          </span>
        )}
        {goal.status === "skipped" && (
          <span className="rounded-full border border-border px-2 py-0.5">
            Skipped
          </span>
        )}
      </div>
      <form action={deleteGoal} className="mt-3">
        <input type="hidden" name="id" value={goal.id} />
        <Button type="submit" variant="outline" size="sm">
          Delete
        </Button>
      </form>
    </article>
  );
}

export default async function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; quarter?: string; notice?: string }>;
}) {
  await requireOwner();
  const params = await searchParams;

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("goals")
    .select(
      "id, level, role, category, title, status, year, quarter, deadline, parent_id, target_year",
    )
    .order("created_at", { ascending: true });

  const goals = (data ?? []) as Goal[];
  const yearGoalsAll = goals.filter((g) => g.level === "year");
  const years = Array.from(
    new Set([2027, 2028, ...yearGoalsAll.map((g) => g.year ?? 0)]),
  )
    .filter((y) => y > 0)
    .sort((a, b) => a - b);

  const year = Number(params.year) || 2027;
  const quarter = [1, 2, 3, 4].includes(Number(params.quarter))
    ? Number(params.quarter)
    : 1;

  const visions = goals.filter((g) => g.level === "vision");
  const yearGoals = yearGoalsAll.filter((g) => g.year === year);

  // The chosen quarter: its Main goal and its Sub goals.
  const inQuarter = goals.filter(
    (g) => g.level === "quarter" && g.year === year && g.quarter === quarter,
  );
  const main = inQuarter.find((g) => g.role === "main");
  const subs = inQuarter.filter((g) => g.role === "sub");
  const subSlots: Array<Goal | null> = Array.from(
    { length: SUB_LIMIT },
    (_, i) => subs[i] ?? null,
  );

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 p-4 md:p-8">
      <div>
        <p className="text-[11px] font-semibold tracking-widest text-primary uppercase">
          My goals
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="mt-2 h-1 w-12 rounded bg-primary" />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <nav
          aria-label="Years"
          className="flex flex-wrap gap-1 rounded-xl bg-muted p-1 w-fit"
        >
          {years.map((y) => (
            <a
              key={y}
              href={`/planner?year=${y}&quarter=${quarter}`}
              aria-current={y === year ? "page" : undefined}
              className={`rounded-lg px-4 py-2 text-sm ${
                y === year
                  ? "bg-primary font-semibold text-primary-foreground"
                  : "hover:bg-background"
              }`}
            >
              {y}
            </a>
          ))}
        </nav>
        <nav
          aria-label="Quarters"
          className="flex flex-wrap gap-1 rounded-xl bg-muted p-1 w-fit"
        >
          {[1, 2, 3, 4].map((q) => (
            <a
              key={q}
              href={`/planner?year=${year}&quarter=${q}`}
              aria-current={q === quarter ? "page" : undefined}
              className={`rounded-lg px-4 py-2 text-sm ${
                q === quarter
                  ? "bg-primary font-semibold text-primary-foreground"
                  : "hover:bg-background"
              }`}
            >
              Q{q}
            </a>
          ))}
        </nav>
      </div>

      {error && (
        <p className="text-sm text-red-700">
          Could not load goals: {error.message}
        </p>
      )}
      {params.notice && (
        <p className="text-sm text-red-700" role="alert">
          {noticeText[params.notice] ?? "Something went wrong."}
        </p>
      )}

      <section className="flex flex-col gap-3">
        <SectionLabel>
          Main goal · Q{quarter} {year}
        </SectionLabel>
        {main ? (
          <div className="rounded-2xl border-2 border-primary bg-card p-6 shadow-sm">
            <p className="text-[11px] font-semibold tracking-widest text-primary uppercase">
              Main goal
            </p>
            <h2 className="mt-1 text-2xl font-bold">{main.title}</h2>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span className="rounded-full bg-muted px-2 py-0.5">
                {categoryLabels[main.category]}
              </span>
              {main.deadline && (
                <span className="rounded-full bg-muted px-2 py-0.5">
                  Due {main.deadline}
                </span>
              )}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              No tasks linked yet.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
            No Main goal for Q{quarter} {year} yet. Add one in the form below.
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel>
          Sub goals · {subs.length} of {SUB_LIMIT}
        </SectionLabel>
        <div className="grid gap-3 sm:grid-cols-2">
          {subSlots.map((slot, i) =>
            slot ? (
              <GoalCard key={slot.id} goal={slot} />
            ) : (
              <div
                key={`empty-${i}`}
                className="flex items-center justify-center rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground"
              >
                Empty slot
              </div>
            ),
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel>Tasks by due date</SectionLabel>
        <div className="rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
          No Asana tasks yet. Once Asana is connected, your open tasks show
          here, earliest due date first.
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <SectionLabel>Goals overview · {year}</SectionLabel>

        {visions.map((v) => (
          <GoalCard key={v.id} goal={v} />
        ))}

        {yearGoals.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No year goals for {year} yet. Add one below.
          </p>
        )}

        {yearGoals.map((yg) => (
          <div
            key={yg.id}
            className="flex flex-col gap-3 rounded-2xl bg-card p-5 shadow-sm"
          >
            <GoalCard goal={yg} />
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel>Add a goal</SectionLabel>
        <div className="rounded-2xl bg-card p-5 shadow-sm">
          <GoalForm yearGoals={yearGoalsAll} />
        </div>
      </section>
    </main>
  );
}
