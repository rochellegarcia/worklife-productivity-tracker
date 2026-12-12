import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { saveAsanaConnection } from "@/lib/asana/connection";
import {
  ASANA_STATE_COOKIE,
  exchangeCode,
  fetchAsanaUser,
} from "@/lib/asana/oauth";
import { requireOwner } from "@/lib/auth/owner";
import { requireEnv } from "@/lib/supabase/server";

// Asana sends the owner back here after they approve (or cancel).
export async function GET(request: Request) {
  const user = await requireOwner();
  const url = new URL(request.url);

  const jar = await cookies();
  const expectedState = jar.get(ASANA_STATE_COOKIE)?.value;
  jar.delete({ name: ASANA_STATE_COOKIE, path: "/api/asana" });

  const back = (result: string) =>
    NextResponse.redirect(
      new URL(`/planner/settings?asana=${result}`, requireEnv("APP_URL")),
    );

  if (url.searchParams.get("error")) return back("denied");

  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (!expectedState || !state || state !== expectedState || !code) {
    return back("state-error");
  }

  try {
    const tokens = await exchangeCode(code);
    const asanaUser = await fetchAsanaUser(tokens.accessToken);
    await saveAsanaConnection(user.id, asanaUser, tokens);
  } catch (error) {
    // Logs the reason only (a status code or a database message), never a token.
    console.error(
      "Asana callback failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return back("error");
  }

  return back("connected");
}
