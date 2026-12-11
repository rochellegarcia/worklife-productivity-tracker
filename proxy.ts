import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Runs before each request. It refreshes the Supabase session cookies so a
// logged-in owner stays logged in. It does not decide who may see a page;
// that is checked in requireOwner() (lib/auth/owner.ts).
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Refreshes the session if needed. Do not remove this call.
  const { data } = await supabase.auth.getUser();

  // Logged-out visitors go straight to the landing page (spec F1).
  // Non-owner accounts are still refused in requireOwner().
  if (!data.user && request.nextUrl.pathname.startsWith("/planner")) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    // Skip static files and images.
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
