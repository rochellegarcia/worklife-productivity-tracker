// Settings for demo mode (spec F2 is for real mode). Empty state for now.
export default function DemoSettingsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
        Nothing to set up in demo mode. Asana connection and link rules show
        here once they are built.
      </p>
    </div>
  );
}
