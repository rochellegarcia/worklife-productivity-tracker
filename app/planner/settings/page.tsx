import { getAsanaConnection } from "@/lib/asana/connection";
import { requireOwner } from "@/lib/auth/owner";
import { Button } from "@/components/ui/button";
import { disconnectAsana } from "./actions";

// Settings holds the Asana connection (spec F2). Link rules come in task 6.5.
export const instant = false;

const notices: Record<string, string> = {
  connected: "Asana connected.",
  denied: "The Asana connection was cancelled.",
  "state-error": "The connection link expired. Try Connect Asana again.",
  error: "Could not connect to Asana. Try again.",
};

const connectClass =
  "inline-flex h-8 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/80";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ asana?: string }>;
}) {
  const user = await requireOwner();
  const { asana } = await searchParams;
  const connection = await getAsanaConnection(user.id);
  const notice = asana ? notices[asana] : undefined;

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold tracking-tight">Settings</h1>

      <section className="flex flex-col gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Asana</h2>

        {notice ? (
          <p role="status" className="text-sm">
            {notice}
          </p>
        ) : null}

        {connection?.status === "connected" ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm">
              Connected as {connection.asanaUserName ?? "your Asana account"}.
            </p>
            <form action={disconnectAsana}>
              <Button type="submit" variant="outline" size="sm">
                Disconnect
              </Button>
            </form>
          </div>
        ) : connection?.status === "reconnect_needed" ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              Your Asana connection expired or was revoked. Reconnect Asana to
              see your tasks again.
            </p>
            <a href="/api/asana/connect" className={connectClass}>
              Reconnect Asana
            </a>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">Not connected.</p>
            <a href="/api/asana/connect" className={connectClass}>
              Connect Asana
            </a>
          </div>
        )}
      </section>
    </main>
  );
}
