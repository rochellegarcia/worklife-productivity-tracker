"use server";

import { redirect } from "next/navigation";
import { isOwnerEmail } from "@/lib/auth/owner";
import { createServerSupabase } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "error"; message: string };

// Email and password login for the owner (spec F1). There is no sign-up:
// the owner account is created once in the Supabase dashboard. Any other
// email is refused before Supabase is even asked.
export async function signIn(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { status: "error", message: "Enter your email and password." };
  }
  if (!isOwnerEmail(email)) {
    return { status: "error", message: "This email can't log in to this app." };
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { status: "error", message: "Wrong email or password." };
  }

  redirect("/planner");
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
}
