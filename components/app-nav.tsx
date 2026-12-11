"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Navigation for the app shell (task 4.3). The same links are used in the
// sidebar (laptop) and in the top bar (phone). basePath is "/demo" for demo mode.
const links = [
  { label: "Planner", path: "planner" },
  { label: "Tasks", path: "tasks" },
  { label: "Settings", path: "settings" },
];

export function AppNav({
  basePath,
  orientation,
}: {
  basePath: string;
  orientation: "vertical" | "horizontal";
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex gap-1",
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
      )}
    >
      {links.map((link) => {
        const href = `${basePath}/${link.path}`;
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={link.path}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
