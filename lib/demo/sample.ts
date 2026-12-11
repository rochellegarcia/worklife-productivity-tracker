// Demo mode sample data (spec F1, plan §2).
// Pure data only: no Supabase, no Asana, no network calls.
// The shapes here are temporary; they are replaced by generated types in task 2.4.

export type GoalLevel = "vision" | "year" | "quarter";
export type GoalRole = "main" | "sub";
export type GoalStatus =
  "not_started" | "active" | "paused" | "done" | "skipped";
export type ProgressType = "tasks" | "number";

export type DemoGoal = {
  id: string;
  level: GoalLevel;
  role: GoalRole | null;
  category: string;
  title: string;
  status: GoalStatus;
  progressType: ProgressType;
  /** Progress from 0 to 100, precomputed for the demo. */
  progress: number;
  year?: number;
  quarter?: number;
  deadline?: string;
  targetYear?: number;
  parentId?: string;
  nextAction?: string;
  /** Number-based goals only. */
  unit?: string;
  current?: number;
  target?: number;
  start?: number;
  linkedTasksDone?: number;
  linkedTasksTotal?: number;
};

export type DemoTask = {
  id: string;
  name: string;
  project: string;
  due: string;
  parentId?: string;
  linkedGoalTitle?: string;
};

export const demoCategories: Record<string, string> = {
  business_career: "Business and career",
  money: "Money",
  learning_skills: "Learning and skills",
  personal_health: "Personal and health",
};

export const demoGoals: DemoGoal[] = [
  {
    id: "vision-money",
    level: "vision",
    role: null,
    category: "money",
    title: "Financial freedom",
    status: "active",
    progressType: "number",
    progress: 20,
    targetYear: 2030,
  },
  {
    id: "year-2027-business",
    level: "year",
    role: null,
    category: "business_career",
    title: "Launch my business",
    status: "active",
    progressType: "tasks",
    progress: 33,
    year: 2027,
  },
  {
    id: "year-2027-money",
    level: "year",
    role: null,
    category: "money",
    title: "Save ₱500,000",
    status: "active",
    progressType: "number",
    progress: 40,
    year: 2027,
    unit: "₱",
    start: 0,
    current: 200000,
    target: 500000,
  },
  {
    id: "q1-main",
    level: "quarter",
    role: "main",
    category: "business_career",
    title: "Launch Matchly",
    status: "active",
    progressType: "tasks",
    progress: 37,
    year: 2027,
    quarter: 1,
    deadline: "2027-03-31",
    parentId: "year-2027-business",
    nextAction: "Send the pilot offer to two clients",
    linkedTasksDone: 3,
    linkedTasksTotal: 8,
  },
  {
    id: "q1-sub-1",
    level: "quarter",
    role: "sub",
    category: "learning_skills",
    title: "Learn Next.js basics",
    status: "active",
    progressType: "tasks",
    progress: 40,
    year: 2027,
    quarter: 1,
    deadline: "2027-03-15",
    parentId: "year-2027-business",
    linkedTasksDone: 2,
    linkedTasksTotal: 5,
  },
  {
    id: "q1-sub-2",
    level: "quarter",
    role: "sub",
    category: "personal_health",
    title: "Lose 1 kg per month",
    status: "active",
    progressType: "number",
    progress: 50,
    year: 2027,
    quarter: 1,
    deadline: "2027-03-31",
    parentId: "year-2027-money",
    unit: "kg",
    start: 68.5,
    current: 67.75,
    target: 67,
  },
  {
    id: "q1-sub-3",
    level: "quarter",
    role: "sub",
    category: "money",
    title: "Set up a bookkeeping routine",
    status: "skipped",
    progressType: "tasks",
    progress: 0,
    year: 2027,
    quarter: 1,
    deadline: "2027-03-31",
    parentId: "year-2027-money",
  },
];

export const demoTasks: DemoTask[] = [
  {
    id: "t1",
    name: "Draft pilot offer",
    project: "Matchly",
    due: "2026-12-20",
    linkedGoalTitle: "Launch Matchly",
  },
  {
    id: "t2",
    name: "Write offer intro",
    project: "Matchly",
    due: "2026-12-18",
    parentId: "t1",
    linkedGoalTitle: "Launch Matchly",
  },
  {
    id: "t3",
    name: "Next.js tutorial, part 3",
    project: "Learning",
    due: "2026-12-12",
    linkedGoalTitle: "Learn Next.js basics",
  },
  {
    id: "t4",
    name: "Book a dentist check-up",
    project: "Personal",
    due: "2026-12-30",
  },
];

export function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
