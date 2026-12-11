import { requireOwner } from "@/lib/auth/owner";

// Placeholder. Asana connection and link rules come in later tasks (6.1, 6.5).
export const instant = false;

export default async function SettingsPage() {
  await requireOwner();
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      <p className="text-sm text-muted-foreground">Coming later.</p>
    </main>
  );
}
