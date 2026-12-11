"use server";

import { isOwnerEmail } from "@/lib/auth/owner";
import { createServerSupabase, requireEnv } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; message: string };

// Sends a magic link, but only to the owner's email (spec F1 owner lock).
// shouldCreateUser is false, so no other account can be created by logging in.
export async function sendMagicLink(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();

  if (!email || !email.includes("@")) {
    return { status: "error", message: "Enter a valid email address." };
  }
  if (!isOwnerEmail(email)) {
    return { status: "error", message: "This email can't log in to this app." };
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${requireEnv("APP_URL")}/auth/callback`,
      shouldCreateUser: false,
    },
  });

  if (error) {
    return {
      status: "error",
      message: "We couldn't send the link. Try again in a minute.",
    };
  }
  return { status: "sent", message: "Check your email for the login link." };
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
}
