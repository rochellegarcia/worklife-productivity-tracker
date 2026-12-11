"use client";

import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";
import { Button } from "@/components/ui/button";

const initial: LoginState = { status: "idle", message: "" };

// Login page (spec F1): magic link by email. Only the owner's email gets a link.
export default function LoginPage() {
  const [state, formAction, pending] = useActionState(sendMagicLink, initial);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          We will email you a link. No password needed.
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
        <Button type="submit" disabled={pending}>
          {pending ? "Sending..." : "Send login link"}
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
    </main>
  );
}
