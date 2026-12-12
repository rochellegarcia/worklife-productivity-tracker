"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteAsanaConnection } from "@/lib/asana/connection";
import { AsanaReconnectError, syncAsana } from "@/lib/asana/sync";
import { requireOwner } from "@/lib/auth/owner";

// Disconnect Asana: removes the stored tokens (spec F2).
// Redirects so the old "connected" notice leaves the address bar.
export async function disconnectAsana(): Promise<void> {
  const user = await requireOwner();
  await deleteAsanaConnection(user.id);
  revalidatePath("/planner/settings");
  redirect("/planner/settings");
}

// Refresh: pulls projects and tasks into the cache (spec F3, plan §5).
// The result goes back to the page as a short notice.
export async function refreshAsana(): Promise<void> {
  const user = await requireOwner();

  let result = "refreshed";
  try {
    const outcome = await syncAsana(user.id);
    if (outcome.status === "skipped") result = "recent";
  } catch (error) {
    result = error instanceof AsanaReconnectError ? "reconnect" : "sync-error";
    console.error(
      "Asana refresh failed:",
      error instanceof Error ? error.message : "unknown error",
    );
  }

  revalidatePath("/planner/settings");
  redirect(`/planner/settings?sync=${result}`);
}
