"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

// A task shown on the dashboard. Asana tasks arrive in Milestone 6; until then
// the dashboard passes an empty list.
export type DashboardTask = {
  id: string;
  name: string;
  due_on: string | null; // YYYY-MM-DD
  url?: string; // opens the task in Asana
};

type View = "today" | "week";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Date as YYYY-MM-DD in the owner's local time zone.
function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Local midnight for a YYYY-MM-DD key.
function dateFromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// The date never changes while the page is open, so nothing to subscribe to.
function subscribeNothing(): () => void {
  return () => {};
}

// Monday of the week that contains d.
function startOfWeek(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const mondayIndex = (copy.getDay() + 6) % 7; // Mon = 0 ... Sun = 6
  copy.setDate(copy.getDate() - mondayIndex);
  return copy;
}

function TaskList({ tasks, empty }: { tasks: DashboardTask[]; empty: string }) {
  if (tasks.length === 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {tasks.map((t) => (
        <li
          key={t.id}
          className="rounded-lg border bg-background px-3 py-2 text-sm"
        >
          {t.url ? (
            <a
              href={t.url}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              {t.name}
            </a>
          ) : (
            t.name
          )}
        </li>
      ))}
    </ul>
  );
}

export function TaskFilter({ tasks }: { tasks: DashboardTask[] }) {
  const [view, setView] = useState<View>("today");
  // The server has no date for this (null), so the browser's own date is only
  // used after the page loads. Avoids a server/browser mismatch near midnight.
  const todayKey = useSyncExternalStore(
    subscribeNothing,
    () => localDateKey(new Date()),
    () => null,
  );

  if (!todayKey) {
    return <p className="text-sm text-muted-foreground">Loading dates…</p>;
  }

  const now = dateFromKey(todayKey);
  const weekStart = startOfWeek(now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });
  const tasksOn = (key: string) => tasks.filter((t) => t.due_on === key);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Show tasks"
          className="grid grid-cols-2 gap-2 sm:w-96"
        >
          <Button
            type="button"
            variant={view === "today" ? "default" : "outline"}
            aria-pressed={view === "today"}
            className="h-12 text-base"
            onClick={() => setView("today")}
          >
            Today
          </Button>
          <Button
            type="button"
            variant={view === "week" ? "default" : "outline"}
            aria-pressed={view === "week"}
            className="h-12 text-base"
            onClick={() => setView("week")}
          >
            This week
          </Button>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled
          title="Personal tasks need the storage step approved first"
        >
          Add personal task
        </Button>
      </div>

      {view === "today" ? (
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm font-semibold">
            {now.toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <div className="mt-3">
            <TaskList tasks={tasksOn(todayKey)} empty="No tasks due today." />
          </div>
        </div>
      ) : (
        <div className="grid gap-2 md:grid-cols-7">
          {days.map((d) => {
            const key = localDateKey(d);
            const isToday = key === todayKey;
            return (
              <div
                key={key}
                className={`min-h-32 rounded-xl border bg-card p-3 ${
                  isToday ? "border-2 border-primary" : ""
                }`}
              >
                <p className="text-xs text-muted-foreground">
                  {dayNames[(d.getDay() + 6) % 7]}
                </p>
                <p className="text-lg font-semibold">{d.getDate()}</p>
                <div className="mt-2">
                  <TaskList tasks={tasksOn(key)} empty="—" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
