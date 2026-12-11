// Shape of a goal row as the planner reads it (spec F4, F5).
// Matches the goals table in supabase/migrations. Replaced by generated
// types in task 2.4.

export type GoalLevel = "vision" | "year" | "quarter";
export type GoalRole = "main" | "sub";
export type GoalCategory =
  "business_career" | "money" | "learning_skills" | "personal_health";
export type GoalStatus =
  "not_started" | "active" | "paused" | "done" | "skipped";

export type Goal = {
  id: string;
  level: GoalLevel;
  role: GoalRole | null;
  category: GoalCategory;
  title: string;
  status: GoalStatus;
  year: number | null;
  quarter: number | null;
  deadline: string | null;
  parent_id: string | null;
  target_year: number | null;
};

export const categoryLabels: Record<GoalCategory, string> = {
  business_career: "Business and career",
  money: "Money",
  learning_skills: "Learning and skills",
  personal_health: "Personal and health",
};

export const categories = Object.keys(categoryLabels) as GoalCategory[];
