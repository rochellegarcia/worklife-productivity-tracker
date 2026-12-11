import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth/owner";
import { signOut } from "@/app/login/actions";
import { Button } from "@/components/ui/button";

// Real planner, protected by the owner lock. The planner screens are built in
// milestone 5; for now this page only proves the login works.
// Blocking route: the owner check must finish before the page is sent.
export const instant = false;

export default async function PlannerPage() {
  const user = await requireOwner();

  async function logout() {
    "use server";
    await signOut();
    redirect("/");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Planner</h1>
      <p className="text-sm text-muted-foreground">
        Logged in as {user.email}. The planner comes in milestone 5.
      </p>
      <form action={logout}>
        <Button type="submit" variant="outline">
          Log out
        </Button>
      </form>
    </main>
  );
}
