"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteAsanaConnection } from "@/lib/asana/connection";
import { requireOwner } from "@/lib/auth/owner";

// Disconnect Asana: removes the stored tokens (spec F2).
// Redirects so the old "connected" notice leaves the address bar.
export async function disconnectAsana(): Promise<void> {
  const user = await requireOwner();
  await deleteAsanaConnection(user.id);
  revalidatePath("/planner/settings");
  redirect("/planner/settings");
}
