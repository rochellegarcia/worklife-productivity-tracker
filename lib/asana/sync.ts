import { createAdminSupabase } from "@/lib/supabase/admin";
import { asanaGetAll, AsanaAuthError } from "./api";
import {
  getAsanaTokens,
  markReconnectNeeded,
  markSyncTime,
  updateAccessToken,
} from "./connection";
import { decryptToken } from "./crypto";
import { refreshAccessToken } from "./oauth";

// Sync into the cache (plan §5, spec F3). Server only.

export const SYNC_INTERVAL_MS = 5 * 60 * 1000;
const COMPLETED_WINDOW_DAYS = 90;
const MAX_SUBTASK_DEPTH = 3;
const REFRESH_MARGIN_MS = 60 * 1000;
const WRITE_CHUNK = 200;

const TASK_FIELDS = [
  "name",
  "completed",
  "completed_at",
  "due_on",
  "permalink_url",
  "parent.gid",
  "num_subtasks",
  "memberships.project.gid",
  "memberships.section.gid",
  "memberships.section.name",
].join(",");

type AsanaProject = {
  gid: string;
  name: string;
  color: string | null;
  archived: boolean;
};

type AsanaTask = {
  gid: string;
  name: string;
  completed: boolean;
  completed_at: string | null;
  due_on: string | null;
  permalink_url: string | null;
  parent: { gid: string } | null;
  num_subtasks: number;
  memberships?: {
    project: { gid: string } | null;
    section: { gid: string; name: string } | null;
  }[];
};

type CacheTaskRow = {
  user_id: string;
  gid: string;
  project_gid: string;
  section_gid: string | null;
  section_name: string | null;
  parent_gid: string | null;
  name: string;
  completed: boolean;
  completed_at: string | null;
  due_on: string | null;
  permalink_url: string | null;
  removed: boolean;
  synced_at: string;
};

export type SyncResult =
  { status: "synced"; projects: number; tasks: number } | { status: "skipped" };

// The owner must reconnect (refresh failed or Asana revoked access).
export class AsanaReconnectError extends Error {}

export async function syncAsana(userId: string): Promise<SyncResult> {
  const conn = await getAsanaTokens(userId);
  if (
    !conn ||
    conn.status !== "connected" ||
    !conn.workspace_gid ||
    !conn.access_token_enc ||
    !conn.refresh_token_enc
  ) {
    throw new Error("Asana is not connected.");
  }

  if (
    conn.last_synced_at &&
    Date.now() - Date.parse(conn.last_synced_at) < SYNC_INTERVAL_MS
  ) {
    return { status: "skipped" };
  }

  try {
    const accessToken = await freshAccessToken(userId, conn);
    const result = await runSync(userId, conn.workspace_gid, accessToken);
    await markSyncTime(userId);
    return { status: "synced", ...result };
  } catch (error) {
    if (error instanceof AsanaAuthError) {
      await markReconnectNeeded(userId);
      throw new AsanaReconnectError("Reconnect Asana.");
    }
    throw error;
  }
}

type TokenRow = {
  access_token_enc: string | null;
  refresh_token_enc: string | null;
  expires_at: string | null;
};

// Refreshes the access token when it is about to expire (plan §4, step 4).
async function freshAccessToken(
  userId: string,
  conn: TokenRow,
): Promise<string> {
  const accessToken = decryptToken(conn.access_token_enc ?? "");
  const expiresAt = conn.expires_at ? Date.parse(conn.expires_at) : 0;
  if (expiresAt - Date.now() > REFRESH_MARGIN_MS) return accessToken;

  try {
    const refreshed = await refreshAccessToken(
      decryptToken(conn.refresh_token_enc ?? ""),
    );
    await updateAccessToken(userId, refreshed.accessToken, refreshed.expiresAt);
    return refreshed.accessToken;
  } catch {
    await markReconnectNeeded(userId);
    throw new AsanaReconnectError("Reconnect Asana.");
  }
}

async function runSync(
  userId: string,
  workspaceGid: string,
  accessToken: string,
): Promise<{ projects: number; tasks: number }> {
  const since = new Date(
    Date.now() - COMPLETED_WINDOW_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();
  const now = new Date().toISOString();

  const projects = await asanaGetAll<AsanaProject>(
    `/workspaces/${workspaceGid}/projects`,
    { opt_fields: "name,color,archived" },
    accessToken,
  );

  // Archived projects are not fetched and not kept in the cache.
  const activeProjects = projects.filter((p) => !p.archived);
  const archivedGids = projects.filter((p) => p.archived).map((p) => p.gid);

  // Open tasks plus tasks completed in the last 90 days (completed_since).
  // A task can appear in more than one project, so keep one row per gid.
  const taskRows = new Map<string, CacheTaskRow>();
  for (const project of activeProjects) {
    const topLevel = await asanaGetAll<AsanaTask>(
      `/projects/${project.gid}/tasks`,
      { completed_since: since, opt_fields: TASK_FIELDS },
      accessToken,
    );
    for (const task of topLevel) {
      const membership = task.memberships?.find(
        (m) => m.project?.gid === project.gid,
      );
      addTaskRow(taskRows, userId, task, {
        projectGid: project.gid,
        sectionGid: membership?.section?.gid ?? null,
        sectionName: membership?.section?.name ?? null,
        parentGid: null,
        now,
      });
      await addSubtasks(
        taskRows,
        userId,
        task,
        project.gid,
        since,
        accessToken,
        now,
        1,
      );
    }
  }

  const projectRows = activeProjects.map((p) => ({
    user_id: userId,
    gid: p.gid,
    name: p.name,
    color: p.color,
    archived: p.archived,
    synced_at: now,
  }));

  const admin = createAdminSupabase();
  if (projectRows.length > 0) {
    const { error } = await admin
      .from("asana_projects")
      .upsert(projectRows, { onConflict: "user_id,gid" });
    if (error) throw new Error("Could not save Asana projects.");
  }

  const rows = [...taskRows.values()];
  for (const chunk of chunks(rows, WRITE_CHUNK)) {
    const { error } = await admin
      .from("asana_tasks")
      .upsert(chunk, { onConflict: "user_id,gid" });
    if (error) throw new Error("Could not save Asana tasks.");
  }

  // Remove archived projects and their tasks from the cache, if an earlier sync stored them.
  if (archivedGids.length > 0) {
    const { error: taskError } = await admin
      .from("asana_tasks")
      .delete()
      .eq("user_id", userId)
      .in("project_gid", archivedGids);
    if (taskError) throw new Error("Could not clean archived Asana tasks.");

    const { error: projectError } = await admin
      .from("asana_projects")
      .delete()
      .eq("user_id", userId)
      .in("gid", archivedGids);
    if (projectError)
      throw new Error("Could not clean archived Asana projects.");
  }

  await flagRemovedTasks(userId, new Set(taskRows.keys()));

  return { projects: activeProjects.length, tasks: rows.length };
}

// Fetches subtasks, and their subtasks, up to MAX_SUBTASK_DEPTH levels.
// Only tasks with num_subtasks > 0 cost an extra call (plan §5).
async function addSubtasks(
  taskRows: Map<string, CacheTaskRow>,
  userId: string,
  parent: AsanaTask,
  projectGid: string,
  since: string,
  accessToken: string,
  now: string,
  depth: number,
): Promise<void> {
  if (parent.num_subtasks === 0 || depth > MAX_SUBTASK_DEPTH) return;

  const subtasks = await asanaGetAll<AsanaTask>(
    `/tasks/${parent.gid}/subtasks`,
    { completed_since: since, opt_fields: TASK_FIELDS },
    accessToken,
  );
  for (const sub of subtasks) {
    addTaskRow(taskRows, userId, sub, {
      projectGid,
      sectionGid: null,
      sectionName: null,
      parentGid: parent.gid,
      now,
    });
    await addSubtasks(
      taskRows,
      userId,
      sub,
      projectGid,
      since,
      accessToken,
      now,
      depth + 1,
    );
  }
}

function addTaskRow(
  taskRows: Map<string, CacheTaskRow>,
  userId: string,
  task: AsanaTask,
  where: {
    projectGid: string;
    sectionGid: string | null;
    sectionName: string | null;
    parentGid: string | null;
    now: string;
  },
): void {
  if (taskRows.has(task.gid)) return;
  taskRows.set(task.gid, {
    user_id: userId,
    gid: task.gid,
    project_gid: where.projectGid,
    section_gid: where.sectionGid,
    section_name: where.sectionName,
    parent_gid: where.parentGid,
    name: task.name,
    completed: task.completed,
    completed_at: task.completed_at,
    due_on: task.due_on,
    permalink_url: task.permalink_url,
    removed: false,
    synced_at: where.now,
  });
}

// A cached open task that Asana no longer returns is flagged as removed.
// Completed tasks are left alone, so old done tasks stay searchable (spec F6).
async function flagRemovedTasks(
  userId: string,
  seen: Set<string>,
): Promise<void> {
  const admin = createAdminSupabase();
  const { data, error } = await admin
    .from("asana_tasks")
    .select("gid")
    .eq("user_id", userId)
    .eq("completed", false)
    .eq("removed", false);

  if (error) throw new Error("Could not check removed Asana tasks.");

  const missing = (data ?? [])
    .map((row) => row.gid)
    .filter((gid) => !seen.has(gid));

  for (const chunk of chunks(missing, WRITE_CHUNK)) {
    const { error: updateError } = await admin
      .from("asana_tasks")
      .update({ removed: true })
      .eq("user_id", userId)
      .in("gid", chunk);
    if (updateError) throw new Error("Could not flag removed Asana tasks.");
  }
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}
