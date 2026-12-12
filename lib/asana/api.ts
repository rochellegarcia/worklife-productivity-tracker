// Read-only Asana API client (plan §5). Server only. Every call is a GET.
const API_URL = "https://app.asana.com/api/1.0";

// Thrown when Asana rejects the access token (401). The caller can refresh once.
export class AsanaAuthError extends Error {}

// Fetches every page of a list endpoint. Asana returns 100 items per page at most.
export async function asanaGetAll<T>(
  path: string,
  params: Record<string, string>,
  accessToken: string,
): Promise<T[]> {
  const items: T[] = [];
  let offset: string | undefined;

  do {
    const query = new URLSearchParams({ ...params, limit: "100" });
    if (offset) query.set("offset", offset);

    const res = await fetch(`${API_URL}${path}?${query.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    if (res.status === 401) {
      throw new AsanaAuthError("Asana rejected the access token.");
    }
    if (!res.ok) {
      throw new Error(`Asana request failed (${res.status}).`);
    }

    const json = (await res.json()) as {
      data: T[];
      next_page?: { offset: string } | null;
    };
    items.push(...json.data);
    offset = json.next_page?.offset;
  } while (offset);

  return items;
}
