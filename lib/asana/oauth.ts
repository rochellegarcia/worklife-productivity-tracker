import { requireEnv } from "@/lib/supabase/server";

// Asana OAuth (plan §4). Server only: the client secret never leaves here.
const AUTHORIZE_URL = "https://app.asana.com/-/oauth_authorize";
const TOKEN_URL = "https://app.asana.com/-/oauth_token";
const API_URL = "https://app.asana.com/api/1.0";

// Cookie that holds the random state value between "Connect" and the callback.
export const ASANA_STATE_COOKIE = "asana_oauth_state";

// Read-only scopes (plan §4). Without a scope list, Asana asks for the default
// identity scopes, which this app is not allowed to request.
const ASANA_SCOPES = "tasks:read projects:read workspaces:read users:read";

export function asanaAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: requireEnv("ASANA_CLIENT_ID"),
    redirect_uri: requireEnv("ASANA_REDIRECT_URI"),
    response_type: "code",
    scope: ASANA_SCOPES,
    state,
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

export type AsanaTokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
};

// Trades the one-time code for tokens. Errors carry only the status code,
// never the response body, so no token can end up in a log.
export async function exchangeCode(code: string): Promise<AsanaTokens> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: requireEnv("ASANA_CLIENT_ID"),
      client_secret: requireEnv("ASANA_CLIENT_SECRET"),
      redirect_uri: requireEnv("ASANA_REDIRECT_URI"),
      code,
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Asana token exchange failed (${res.status}).`);
  }
  const json = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: new Date(Date.now() + json.expires_in * 1000).toISOString(),
  };
}

// Gets a new access token with the stored refresh token (plan §4, step 4).
// Asana may not return a new refresh token, so the caller keeps the old one.
export async function refreshAccessToken(
  refreshToken: string,
): Promise<{ accessToken: string; expiresAt: string }> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: requireEnv("ASANA_CLIENT_ID"),
      client_secret: requireEnv("ASANA_CLIENT_SECRET"),
      refresh_token: refreshToken,
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Asana token refresh failed (${res.status}).`);
  }
  const json = (await res.json()) as {
    access_token: string;
    expires_in: number;
  };
  return {
    accessToken: json.access_token,
    expiresAt: new Date(Date.now() + json.expires_in * 1000).toISOString(),
  };
}

export type AsanaUser = {
  gid: string;
  name: string;
  workspaceGid: string | null;
};

// Reads who the user is and which workspace to use (the first one Asana lists).
export async function fetchAsanaUser(accessToken: string): Promise<AsanaUser> {
  const res = await fetch(
    `${API_URL}/users/me?opt_fields=name,workspaces.gid`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    },
  );
  if (!res.ok) {
    throw new Error(`Asana user lookup failed (${res.status}).`);
  }
  const { data } = (await res.json()) as {
    data: { gid: string; name: string; workspaces?: { gid: string }[] };
  };
  return {
    gid: data.gid,
    name: data.name,
    workspaceGid: data.workspaces?.[0]?.gid ?? null,
  };
}
