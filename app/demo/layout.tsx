import Link from "next/link";
import { AppNav, type NavLink } from "@/components/app-nav";

// Demo links: Planner, Tasks and Settings (all with sample data).
const demoLinks: NavLink[] = [
  { label: "Planner", href: "/demo/planner" },
  { label: "Tasks", href: "/demo/tasks" },
  { label: "Settings", href: "/demo/settings" },
];

// App shell for demo mode (task 4.3, plan §8). Sidebar on laptop widths,
// top bar with links on phone widths. Shows "Demo data" on every page.
// This layout reads no data and calls no server code.
export default function DemoLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-56 shrink-0 flex-col gap-4 border-r bg-card p-4 md:flex">
        <Link href="/" className="px-3 font-semibold">
          WorkLife Tracker
        </Link>
        <span className="mx-3 w-fit rounded bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-950">
          Demo data
        </span>
        <AppNav links={demoLinks} orientation="vertical" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-col gap-3 border-b bg-card px-4 py-3 md:hidden">
          <div className="flex items-center justify-between">
            <Link href="/" className="font-semibold">
              WorkLife Tracker
            </Link>
            <span className="rounded bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-950">
              Demo data
            </span>
          </div>
          <AppNav links={demoLinks} orientation="horizontal" />
        </header>

        <main className="w-full max-w-5xl p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
