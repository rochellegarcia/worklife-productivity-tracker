import Link from "next/link";
import { Button } from "@/components/ui/button";

// Landing page (spec F1). Log in goes to the owner login. Try demo opens the
// demo app with sample data and never calls the database or Asana.
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background p-8 text-center">
      <h1 className="max-w-md text-3xl font-semibold tracking-tight">
        Plan from vision to quarter, and see real progress
      </h1>
      <p className="max-w-md text-muted-foreground">
        Goals linked to your Asana tasks. Demo mode uses sample data only.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button render={<Link href="/login" />} nativeButton={false}>
          Log in
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/demo/planner" />}
        >
          Try demo
        </Button>
      </div>
    </main>
  );
}
