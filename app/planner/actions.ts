"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth/owner";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import {
  categories,
  type GoalCategory,
  type GoalLevel,
} from "@/lib/goals/types";

type GoalInsert = Database["public"]["Tables"]["goals"]["Insert"];

export type GoalFormState = {
  status: "idle" | "error" | "saved";
  message: string;
};

const levels: GoalLevel[] = ["vision", "year", "quarter"];

// Friendly text for the rules in the database (migration 2.2). The database
// is the real check; these messages only make the refusal readable.
const ruleMessages: Array<[string, string]> = [
  [
    "this quarter already has a main goal",
    "This quarter already has a main goal.",
  ],
  [
    "this quarter already has 4 sub goals",
    "This quarter already has 4 sub goals.",
  ],
  ["outside the quarter", "The deadline must fall within that quarter."],
  [
    "must link to a year goal",
    "A quarter goal must link to a year goal for the same year.",
  ],
  [
    "goals_role_only_for_quarter",
    "Only quarter goals have a role (Main or Sub).",
  ],
  [
    "goals_quarter_fields",
    "Quarter goals need a year, quarter, deadline and parent goal.",
  ],
  ["goals_vision_needs_target_year", "A vision needs a target year."],
  ["goals_year_needs_year", "A year goal needs a year."],
  ["goals_one_main_per_quarter", "This quarter already has a main goal."],
];

function readableError(message: string): string {
  const match = ruleMessages.find(([text]) => message.includes(text));
  return match
    ? match[1]
    : "Could not save the goal. Check the fields and try again.";
}

function toInt(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const n = Number(text);
  return Number.isInteger(n) ? n : null;
}

export async function createGoal(
  _prev: GoalFormState,
  formData: FormData,
): Promise<GoalFormState> {
  const user = await requireOwner();

  const level = String(formData.get("level") ?? "");
  const category = String(formData.get("category") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const role = String(formData.get("role") ?? "");
  const deadline = String(formData.get("deadline") ?? "").trim();
  const parentId = String(formData.get("parent_id") ?? "").trim();
  const year = toInt(formData.get("year"));
  const quarter = toInt(formData.get("quarter"));
  const targetYear = toInt(formData.get("target_year"));

  const fail = (message: string): GoalFormState => ({
    status: "error",
    message,
  });

  if (!title) return fail("Add a title.");
  if (!levels.includes(level as GoalLevel)) return fail("Pick a level.");
  if (!categories.includes(category as GoalCategory))
    return fail("Pick a category.");

  // Level and category were checked against the lists above, so the casts are safe.
  const row: GoalInsert = {
    user_id: user.id,
    level: level as GoalLevel,
    category: category as GoalCategory,
    title,
    status: "not_started",
  };

  if (level === "vision") {
    if (!targetYear) return fail("A vision needs a target year.");
    row.target_year = targetYear;
  }

  if (level === "year") {
    if (!year) return fail("A year goal needs a year.");
    row.year = year;
  }

  if (level === "quarter") {
    if (!year) return fail("Pick the year.");
    if (!quarter || quarter < 1 || quarter > 4)
      return fail("Pick a quarter (1 to 4).");
    if (role !== "main" && role !== "sub")
      return fail("Pick Main goal or Sub goal.");
    if (!deadline) return fail("Pick a deadline.");
    if (!parentId)
      return fail("Pick the year goal this quarter goal supports.");
    row.year = year;
    row.quarter = quarter;
    row.role = role as "main" | "sub";
    row.deadline = deadline;
    row.parent_id = parentId;
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.from("goals").insert(row);

  if (error) return fail(readableError(error.message));

  revalidatePath("/planner", "layout");
  return { status: "saved", message: "Goal saved." };
}

export async function deleteGoal(formData: FormData): Promise<void> {
  await requireOwner();

  const id = String(formData.get("id") ?? "");
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("goals").delete().eq("id", id);

  if (error) {
    // 23503: the goal still has goals under it (parent link is restricted).
    const notice = error.code === "23503" ? "has-children" : "delete-failed";
    redirect(`/planner/goals?notice=${notice}`);
  }

  revalidatePath("/planner", "layout");
}
