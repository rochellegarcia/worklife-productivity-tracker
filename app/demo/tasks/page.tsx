import { demoTasks, formatDate } from "@/lib/demo/sample";

// Demo task list (spec F3, simplified). Subtasks are shown under their
// parent. The full unified view with filters comes in task 6.3.
export default function DemoTasksPage() {
  const parents = demoTasks.filter((t) => !t.parentId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
        <p className="text-sm text-muted-foreground">
          Open tasks from all projects. Sample data.
        </p>
      </div>

      <ul className="divide-y rounded-xl border bg-card">
        {parents.map((task) => (
          <li key={task.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{task.name}</span>
              <span className="text-xs text-muted-foreground">
                {task.project} · Due {formatDate(task.due)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {task.linkedGoalTitle
                ? `Goal: ${task.linkedGoalTitle}`
                : "Not linked to a goal"}
            </p>
            <ul className="mt-2 flex flex-col gap-1 border-l pl-4">
              {demoTasks
                .filter((sub) => sub.parentId === task.id)
                .map((sub) => (
                  <li key={sub.id} className="text-sm text-muted-foreground">
                    {sub.name} · Due {formatDate(sub.due)}
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
