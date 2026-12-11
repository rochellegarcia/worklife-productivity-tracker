import { connection, NextResponse, type NextRequest } from "next/server";
import { isOwnerEmail } from "@/lib/auth/owner";
import { createServerSupabase, requireEnv } from "@/lib/supabase/server";

// Magic link lands here. Exchanges the code for a session, then checks the
// owner lock. A session for any other email is signed out right away.
export async function GET(request: NextRequest) {
  // Wait for the real request, so env vars are read at runtime, not at build.
  await connection();
  const appUrl = requireEnv("APP_URL");
  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${appUrl}/login`);
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${appUrl}/login`);
  }

  const { data } = await supabase.auth.getUser();
  if (!isOwnerEmail(data.user?.email)) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${appUrl}/login`);
  }

  return NextResponse.redirect(`${appUrl}/planner`);
}
