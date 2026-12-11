import { redirect } from "next/navigation";

// /demo opens the planner, the first screen of demo mode.
export default function DemoIndex() {
  redirect("/demo/planner");
}
