"use client";

import { useActionState, useState } from "react";
import { createGoal, type GoalFormState } from "./actions";
import { Button } from "@/components/ui/button";
import { categories, categoryLabels, type Goal } from "@/lib/goals/types";

const initial: GoalFormState = { status: "idle", message: "" };

// Form to add a vision, year or quarter goal (spec F5). Fields that do not
// apply to the chosen level are hidden. The database checks the rules.
export function GoalForm({ yearGoals }: { yearGoals: Goal[] }) {
  const [state, formAction, pending] = useActionState(createGoal, initial);
  const [level, setLevel] = useState<"vision" | "year" | "quarter">("quarter");

  const fieldClass =
    "rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1 sm:col-span-2">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="level" className="text-sm font-medium">
          Level
        </label>
        <select
          id="level"
          name="level"
          value={level}
          onChange={(e) =>
            setLevel(e.target.value as "vision" | "year" | "quarter")
          }
          className={fieldClass}
        >
          <option value="vision">Vision</option>
          <option value="year">Year goal</option>
          <option value="quarter">Quarter goal</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="category" className="text-sm font-medium">
          Category
        </label>
        <select
          id="category"
          name="category"
          defaultValue="money"
          className={fieldClass}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {categoryLabels[c]}
            </option>
          ))}
        </select>
      </div>

      {level === "vision" && (
        <div className="flex flex-col gap-1">
          <label htmlFor="target_year" className="text-sm font-medium">
            Target year
          </label>
          <input
            id="target_year"
            name="target_year"
            type="number"
            min={2000}
            max={2100}
            required
            className={fieldClass}
          />
        </div>
      )}

      {(level === "year" || level === "quarter") && (
        <div className="flex flex-col gap-1">
          <label htmlFor="year" className="text-sm font-medium">
            Year
          </label>
          <input
            id="year"
            name="year"
            type="number"
            min={2000}
            max={2100}
            required
            className={fieldClass}
          />
        </div>
      )}

      {level === "quarter" && (
        <>
          <div className="flex flex-col gap-1">
            <label htmlFor="quarter" className="text-sm font-medium">
              Quarter
            </label>
            <select
              id="quarter"
              name="quarter"
              defaultValue="1"
              className={fieldClass}
            >
              <option value="1">Q1</option>
              <option value="2">Q2</option>
              <option value="3">Q3</option>
              <option value="4">Q4</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="role" className="text-sm font-medium">
              Role
            </label>
            <select
              id="role"
              name="role"
              defaultValue="sub"
              className={fieldClass}
            >
              <option value="main">Main goal (one per quarter)</option>
              <option value="sub">Sub goal (up to 4 per quarter)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="deadline" className="text-sm font-medium">
              Deadline
            </label>
            <input
              id="deadline"
              name="deadline"
              type="date"
              required
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="parent_id" className="text-sm font-medium">
              Supports year goal
            </label>
            <select
              id="parent_id"
              name="parent_id"
              required
              className={fieldClass}
              defaultValue=""
            >
              <option value="" disabled>
                Pick a year goal
              </option>
              {yearGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({g.year})
                </option>
              ))}
            </select>
          </div>
        </>
      )}

      <div className="flex flex-col gap-2 sm:col-span-2">
        <Button type="submit" disabled={pending} className="w-fit">
          {pending ? "Saving..." : "Save goal"}
        </Button>
        <p
          role="status"
          aria-live="polite"
          className={
            state.status === "error"
              ? "text-sm text-red-700"
              : "text-sm text-muted-foreground"
          }
        >
          {state.message}
        </p>
      </div>
    </form>
  );
}
