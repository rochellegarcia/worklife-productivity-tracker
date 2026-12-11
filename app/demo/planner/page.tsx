import {
  demoCategories,
  demoGoals,
  formatDate,
  type DemoGoal,
} from "@/lib/demo/sample";

// Demo planner (spec F4, F5). Year view: Vision → Year goals → Q1 goal
// with the Main goal first and the Sub goals below it.

function ProgressBar({ value }: { value: number }) {
  return (
    <div
      className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${value}% done`}
    >
      <div className="h-full bg-primary" style={{ width: `${value}%` }} />
    </div>
  );
}

function progressLabel(goal: DemoGoal): string {
  if (
    goal.progressType === "number" &&
    goal.unit &&
    goal.current !== undefined
  ) {
    return `${goal.start ?? 0} → ${goal.current} ${goal.unit} · ${goal.progress}%`;
  }
  if (goal.linkedTasksTotal) {
    return `${goal.linkedTasksDone} of ${goal.linkedTasksTotal} tasks done`;
  }
  return "No tasks linked yet";
}

function CategoryTag({ category }: { category: string }) {
  return (
    <span className="mr-2 inline-block rounded-full bg-muted px-2 py-0.5 text-xs">
      {demoCategories[category] ?? category}
    </span>
  );
}

export default function DemoPlannerPage() {
  const vision = demoGoals.find((g) => g.level === "vision");
  const yearGoals = demoGoals.filter(
    (g) => g.level === "year" && g.year === 2027,
  );
  const quarterGoals = demoGoals.filter(
    (g) => g.level === "quarter" && g.year === 2027 && g.quarter === 1,
  );
  const main = quarterGoals.find((g) => g.role === "main");
  const subs = quarterGoals.filter((g) => g.role === "sub");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Planner</h1>
        <p className="text-sm text-muted-foreground">
          Year 2027 · all categories
        </p>
      </div>

      {vision && (
        <section className="rounded-xl border bg-card p-4">
          <CategoryTag category={vision.category} />
          <span className="text-xs text-muted-foreground">
            by {vision.targetYear}
          </span>
          <h2 className="mt-1 font-medium">{vision.title}</h2>
          <p className="text-xs text-muted-foreground">
            Progress comes from the year goals under it.
          </p>
        </section>
      )}

      {yearGoals.map((year) => (
        <section key={year.id} className="rounded-xl border bg-card p-4">
          <CategoryTag category={year.category} />
          <h2 className="mt-1 font-medium">{year.title}</h2>
          <p className="text-xs text-muted-foreground">
            {year.progressType === "number" && year.unit
              ? `${year.current} of ${year.target} ${year.unit} · ${year.progress}%`
              : `${year.progress}%, average of the quarter goals under it`}
          </p>
          <ProgressBar value={year.progress} />

          <h3 className="mt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Q1 2027
          </h3>

          {main && (
            <article className="mt-2 rounded-xl border-2 border-primary bg-card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Main goal
              </p>
              <h4 className="mt-1 text-lg font-semibold">{main.title}</h4>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <CategoryTag category={main.category} />
                <span className="rounded-full bg-muted px-2 py-0.5">
                  Due {formatDate(main.deadline!)}
                </span>
              </div>
              <ProgressBar value={main.progress} />
              <p className="mt-2 text-sm text-muted-foreground">
                {progressLabel(main)}
                {main.nextAction ? ` · Next: ${main.nextAction}` : ""}
              </p>
            </article>
          )}

          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {subs.map((sub) => (
              <article
                key={sub.id}
                className={`rounded-xl border bg-card p-4 ${sub.status === "skipped" ? "opacity-60" : ""}`}
              >
                <CategoryTag category={sub.category} />
                {sub.status === "skipped" && (
                  <span className="rounded-full border px-2 py-0.5 text-xs">
                    Skipped
                  </span>
                )}
                <h4 className="mt-2 font-medium">{sub.title}</h4>
                <p className="text-xs text-muted-foreground">
                  Due {formatDate(sub.deadline!)} · {progressLabel(sub)}
                </p>
                {sub.status !== "skipped" && (
                  <ProgressBar value={sub.progress} />
                )}
              </article>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Q1 2027 has 1 main and {subs.length} sub goals. Up to 4 sub goals
            are allowed.
          </p>
        </section>
      ))}
    </div>
  );
}
