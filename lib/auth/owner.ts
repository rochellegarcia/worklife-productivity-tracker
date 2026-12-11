import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabase, requireEnv } from "@/lib/supabase/server";

// Owner lock (spec F1): only the owner's email may use the real app.
// Compared in lower case so "Name@Mail.com" and "name@mail.com" match.
export function isOwnerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (
    email.trim().toLowerCase() ===
    requireEnv("OWNER_EMAIL").trim().toLowerCase()
  );
}

// For protected pages: sends visitors who are not logged in, or not the
// owner, back to the landing page. Returns the owner's user when allowed.
export async function requireOwner() {
  // Wait for the real request, so the session is checked per visit, not at build.
  await connection();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user || !isOwnerEmail(data.user.email)) {
    redirect("/");
  }
  return data.user;
}
