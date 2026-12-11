import Link from "next/link";
import { redirect } from "next/navigation";
import { AppNav, type NavLink } from "@/components/app-nav";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/lib/auth/owner";
import { createServerSupabase } from "@/lib/supabase/server";

// Sidebar for the real app. Tasks Goals Overview is the main dashboard.
const realLinks: NavLink[] = [
  { label: "Tasks Goals Overview", href: "/planner" },
  { label: "Calendar", href: "/planner/calendar" },
  { label: "Goals Tracker", href: "/planner/goals" },
  { label: "Progress Assessment", href: "/planner/progress" },
  { label: "Settings", href: "/planner/settings" },
];

// App shell for the real (logged-in) app. Dark sidebar with a red active item
// on laptop; light top bar on phone. Look follows the layout the owner liked.
export default async function PlannerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requireOwner();

  async function logout() {
    "use server";
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
    redirect("/");
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-56 shrink-0 flex-col gap-6 bg-zinc-950 p-4 text-zinc-100 md:flex">
        <div className="flex items-center gap-3 px-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            W
          </span>
          <div>
            <p className="text-sm font-semibold">WorkLife Tracker</p>
            <p className="text-xs tracking-wide text-muted-foreground">
              PLAN · TRACK · REVIEW
            </p>
          </div>
        </div>

        <div>
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-widest text-muted-foreground">
            MAIN
          </p>
          <AppNav links={realLinks} orientation="vertical" variant="dark" />
        </div>

        <div className="mt-auto flex flex-col gap-3 border-t border-border pt-4">
          <p className="truncate px-2 text-xs text-muted-foreground">
            {user.email}
          </p>
          <form action={logout}>
            <Button type="submit" variant="outline" size="sm">
              Log out
            </Button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b bg-card px-4 py-3 md:px-8">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              <Link href="/" className="font-semibold text-zinc-900 md:hidden">
                WorkLife Tracker
              </Link>
              <span className="hidden md:inline">Planner / Dashboard</span>
            </p>
            <div className="md:hidden">
              <form action={logout}>
                <Button type="submit" variant="outline" size="sm">
                  Log out
                </Button>
              </form>
            </div>
          </div>
          <div className="mt-3 md:hidden">
            <AppNav links={realLinks} orientation="horizontal" />
          </div>
        </header>

        <div className="w-full">{children}</div>
      </div>
    </div>
  );
}
