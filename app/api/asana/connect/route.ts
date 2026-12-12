import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { asanaAuthorizeUrl, ASANA_STATE_COOKIE } from "@/lib/asana/oauth";
import { requireOwner } from "@/lib/auth/owner";

// "Connect Asana": sends the owner to Asana with a random state value.
// The callback checks that the same value comes back (blocks forged callbacks).
export async function GET() {
  await requireOwner();

  const state = randomBytes(32).toString("hex");
  const jar = await cookies();
  jar.set(ASANA_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/asana",
    maxAge: 600,
  });

  return NextResponse.redirect(asanaAuthorizeUrl(state));
}
