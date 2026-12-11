import { requireOwner } from "@/lib/auth/owner";

// Placeholder. The calendar is not built yet (see the notes in the UI step).
export const instant = false;

export default async function CalendarPage() {
  await requireOwner();
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-3xl font-bold tracking-tight">Calendar</h1>
      <p className="text-sm text-muted-foreground">Coming later.</p>
    </main>
  );
}
