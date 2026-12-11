"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavLink = { label: string; href: string };

// Navigation for the app shell (task 4.3). The caller passes the links, so the
// demo and the real app each show only the pages that exist.
// variant "dark" is for the black sidebar; "light" is for the phone top bar.
export function AppNav({
  links,
  orientation,
  variant = "light",
}: {
  links: NavLink[];
  orientation: "vertical" | "horizontal";
  variant?: "light" | "dark";
}) {
  const pathname = usePathname();
  const dark = variant === "dark";

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex gap-1",
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
      )}
    >
      {links.map((link) => {
        const active =
          pathname === link.href || pathname.startsWith(link.href + "/");
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              dark
                ? active
                  ? "bg-zinc-800 font-semibold text-white"
                  : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
                : active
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
