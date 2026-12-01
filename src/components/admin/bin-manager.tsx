"use client";

// The Recycle bin lists (owner only): each item has Restore, and Permanently delete behind a confirmation box.
import * as Dialog from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BinItem } from "@/lib/data/admin";
import { formatLongDate } from "@/lib/format";
import { useHydrated } from "@/lib/use-hydrated";
import { AdminCard, outlineButton } from "./card";
import { StatusText, useSave } from "./form";
import { send, type Result } from "./requests";

type Removed = { id: string; name: string; email: string };

// One row in a list: what it is, what permanently deleting it does, and where restoring and erasing are sent.
type Entry = {
  id: string;
  name: string;
  detail: string;
  warning: string;
  restore: () => Promise<Result>;
  purge: () => Promise<Result>;
};

const smallButton =
  "h-9 rounded-full px-4 text-xs font-semibold ring-1 ring-line hover:bg-admin-bg disabled:cursor-not-allowed disabled:opacity-60";

// The Permanently delete button and its confirmation box, which says plainly that it cannot be undone.
function PurgeButton({ entry, onDone }: { entry: Entry; onDone: () => void }) {
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const { status, run, busy } = useSave();

  async function purge() {
    const result = await run(entry.purge, "Permanently deleted.");
    if (!result.ok) return;
    setOpen(false);
    onDone();
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger disabled={!hydrated} className={`${smallButton} text-danger`}>
        Permanently delete<span className="sr-only"> {entry.name}</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-navy-deep/50" />
        <Dialog.Content className="admin-theme fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-card bg-white p-6 text-ink shadow-xl">
          <Dialog.Title className="font-serif text-2xl text-navy">Permanently delete {entry.name}?</Dialog.Title>
          <Dialog.Description className="mt-3 text-sm leading-relaxed text-muted">{entry.warning}</Dialog.Description>
          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            <StatusText status={status} />
            <Dialog.Close className={outlineButton}>Keep it</Dialog.Close>
            <button
              type="button"
              onClick={() => void purge()}
              disabled={busy}
              className="h-10 rounded-full bg-danger px-5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {busy ? "Deleting..." : "Yes, permanently delete"}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// One card of the bin: its items with their buttons, or a note that it is empty.
function BinList({ title, empty, entries }: { title: string; empty: string; entries: Entry[] }) {
  const router = useRouter();
  const { status, run, busy } = useSave();

  async function restore(entry: Entry) {
    const result = await run(entry.restore, `${entry.name} is back.`);
    if (result.ok) router.refresh();
  }

  return (
    <AdminCard title={title}>
      {entries.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-semibold text-navy">{e.name}</p>
                <p className="text-sm text-muted">{e.detail}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void restore(e)}
                  className={`${smallButton} text-navy`}
                >
                  Restore<span className="sr-only"> {e.name}</span>
                </button>
                <PurgeButton entry={e} onDone={() => router.refresh()} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3">
        <StatusText status={status} />
      </div>
    </AdminCard>
  );
}

export function BinManager({ homes, posts, team }: { homes: BinItem[]; posts: BinItem[]; team: Removed[] }) {
  const deleted = (item: BinItem) => (item.deleted_at ? `Deleted ${formatLongDate(item.deleted_at)}` : "Deleted");
  const binEntry = (kind: "home" | "post", item: BinItem): Entry => ({
    id: item.id,
    name: item.name,
    detail: deleted(item),
    warning: "This can't be undone. It is erased from the bin, with any photos, and an alert email is sent.",
    restore: () => send(`/api/admin/bin/${kind}/${item.id}`, "PATCH"),
    purge: () => send(`/api/admin/bin/${kind}/${item.id}`, "DELETE"),
  });
  // Restoring a team member switches their access back on, with the role they had.
  const teamEntry = (m: Removed): Entry => ({
    id: m.id,
    name: m.name,
    detail: m.email,
    warning:
      "This can't be undone. Their login, email and password are deleted. Their name stays on the inquiries, posts and records from their time on the team.",
    restore: () => send(`/api/admin/team/members/${m.id}`, "PATCH", { active: true }),
    purge: () => send(`/api/admin/team/members/${m.id}`, "DELETE"),
  });

  return (
    <div className="flex flex-col gap-6">
      <BinList title="Homes" empty="No deleted homes." entries={homes.map((h) => binEntry("home", h))} />
      <BinList title="Blog posts" empty="No deleted blog posts." entries={posts.map((p) => binEntry("post", p))} />
      <BinList title="Team members" empty="No removed team members." entries={team.map(teamEntry)} />
    </div>
  );
}
