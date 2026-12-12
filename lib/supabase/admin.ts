import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { requireEnv } from "./server";

// Service-role client. It bypasses Row Level Security, so use it only on the
// server and only for the token table (asana_connections), which has no
// grants for anon or authenticated. Never import this in browser code.
export function createAdminSupabase() {
  return createClient<Database>(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
