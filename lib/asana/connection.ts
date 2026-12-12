import { createAdminSupabase } from "@/lib/supabase/admin";
import { encryptToken } from "./crypto";
import type { AsanaTokens, AsanaUser } from "./oauth";

// Reads and writes the server-only asana_connections table (plan §4).
// Only server code calls these. They use the service-role client, which
// bypasses RLS, so every call passes the owner's user id explicitly.

export type AsanaConnectionStatus =
  "connected" | "reconnect_needed" | "disconnected";

export type AsanaConnectionView = {
  status: AsanaConnectionStatus;
  asanaUserName: string | null;
  lastSyncedAt: string | null;
};

// Safe to show on the page: no tokens are read or returned here.
export async function getAsanaConnection(
  userId: string,
): Promise<AsanaConnectionView | null> {
  const admin = createAdminSupabase();
  const { data, error } = await admin
    .from("asana_connections")
    .select("status, asana_user_name, last_synced_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error("Could not read the Asana connection.");
  if (!data) return null;
  return {
    status: data.status as AsanaConnectionStatus,
    asanaUserName: data.asana_user_name,
    lastSyncedAt: data.last_synced_at,
  };
}

// Full row with the decrypted tokens. Used only by the sync (server code).
export async function getAsanaTokens(userId: string) {
  const admin = createAdminSupabase();
  const { data, error } = await admin
    .from("asana_connections")
    .select(
      "status, workspace_gid, access_token_enc, refresh_token_enc, expires_at, last_synced_at",
    )
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error("Could not read the Asana connection.");
  return data;
}

// Saves a refreshed access token (encrypted) and its expiry time.
export async function updateAccessToken(
  userId: string,
  accessToken: string,
  expiresAt: string,
): Promise<void> {
  const admin = createAdminSupabase();
  const { error } = await admin
    .from("asana_connections")
    .update({
      access_token_enc: encryptToken(accessToken),
      expires_at: expiresAt,
    })
    .eq("user_id", userId);

  if (error) throw new Error("Could not save the refreshed Asana token.");
}

export async function markSyncTime(userId: string): Promise<void> {
  const admin = createAdminSupabase();
  const { error } = await admin
    .from("asana_connections")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("user_id", userId);

  if (error) throw new Error("Could not save the sync time.");
}

// Used when the refresh token no longer works (plan §4, step 4).
export async function markReconnectNeeded(userId: string): Promise<void> {
  const admin = createAdminSupabase();
  await admin
    .from("asana_connections")
    .update({ status: "reconnect_needed" })
    .eq("user_id", userId);
}

export async function saveAsanaConnection(
  userId: string,
  user: AsanaUser,
  tokens: AsanaTokens,
): Promise<void> {
  const admin = createAdminSupabase();
  const { error } = await admin.from("asana_connections").upsert({
    user_id: userId,
    asana_user_gid: user.gid,
    asana_user_name: user.name,
    workspace_gid: user.workspaceGid,
    access_token_enc: encryptToken(tokens.accessToken),
    refresh_token_enc: encryptToken(tokens.refreshToken),
    expires_at: tokens.expiresAt,
    status: "connected",
  });

  if (error) {
    throw new Error(`Could not save the Asana connection: ${error.message}`);
  }
}

// Disconnect: removes the stored tokens and the connection row.
export async function deleteAsanaConnection(userId: string): Promise<void> {
  const admin = createAdminSupabase();
  const { error } = await admin
    .from("asana_connections")
    .delete()
    .eq("user_id", userId);

  if (error) throw new Error("Could not disconnect Asana.");
}
