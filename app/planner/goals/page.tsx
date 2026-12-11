import { createServerSupabase } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth/owner";
import type { Goal } from "@/lib/goals/types";
import { GoalCard } from "../goal-card";
import { GoalForm } from "../goal-form";

// Goals Tracker (UI step): every vision and year goal, plus the form to add
// goals. The dashboard is at /planner. Blocking route, so the owner check
// finishes before the page is sent.
export const instant = false;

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

export default async function GoalsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; notice?: string }>;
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
  const visions = goals.filter((g) => g.level === "vision");
  const yearGoals = yearGoalsAll.filter((g) => g.year === year);

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 p-4 md:p-8">
      <div>
        <p className="text-[11px] font-semibold tracking-widest text-primary uppercase">
          My goals
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">
          Goals Tracker
        </h1>
        <div className="mt-2 h-1 w-12 rounded bg-primary" />
      </div>

      <nav
        aria-label="Years"
        className="flex w-fit flex-wrap gap-1 rounded-xl bg-muted p-1"
      >
        {years.map((y) => (
          <a
            key={y}
            href={`/planner/goals?year=${y}`}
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
