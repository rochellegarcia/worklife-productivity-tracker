import { Button } from "@/components/ui/button";

// Placeholder home page for task 1.1. The real landing page (Log in · Try demo)
// comes in task 4.2.
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background p-8 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">
        WorkLife Productivity Tracker
      </h1>
      <p className="max-w-md text-muted-foreground">
        Setup in progress. The app itself is coming soon.
      </p>
      <Button>Get started</Button>
    </main>
  );
}
