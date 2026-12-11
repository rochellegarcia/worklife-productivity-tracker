"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";
import { Button } from "@/components/ui/button";

const initial: LoginState = { status: "idle", message: "" };

// Owner login (spec F1): email and password. Demo mode is separate, at /demo.
export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initial);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Only the owner can log in to the real app.
        </p>
      </div>

      <form action={formAction} className="flex flex-col gap-3">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />

        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />

        <Button type="submit" disabled={pending}>
          {pending ? "Logging in..." : "Log in"}
        </Button>
      </form>

      <p
        role="status"
        aria-live="polite"
        className={
          state.status === "error"
            ? "text-sm text-red-700"
            : "text-sm text-muted-foreground"
        }
      >
        {state.message}
      </p>

      <p className="text-sm">
        <a href="/demo/planner" className="underline underline-offset-4">
          Try the demo instead
        </a>
      </p>
    </main>
  );
}
