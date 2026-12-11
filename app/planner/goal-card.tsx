import { categoryLabels, type Goal } from "@/lib/goals/types";
import { Button } from "@/components/ui/button";
import { deleteGoal } from "./actions";

// One goal as a card. The dashboard shows it read-only; the Goals Tracker
// page passes showDelete so the owner can remove it.
export function GoalCard({
  goal,
  main = false,
  showDelete = true,
}: {
  goal: Goal;
  main?: boolean;
  showDelete?: boolean;
}) {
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
      {showDelete && (
        <form action={deleteGoal} className="mt-3">
          <input type="hidden" name="id" value={goal.id} />
          <Button type="submit" variant="outline" size="sm">
            Delete
          </Button>
        </form>
      )}
    </article>
  );
}
