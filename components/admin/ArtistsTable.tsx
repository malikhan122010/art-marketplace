"use client";

import { useMemo, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { setShopStatus } from "@/lib/actions/admin";
import type { AdminArtist } from "@/lib/data/admin";
import { publicStorageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/cn";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

/* Every live or paused shop, with search and pause / restore (Stage 9). */
export function ArtistsTable({ artists }: { artists: AdminArtist[] }) {
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"all" | "approved" | "suspended">("all");
  const [target, setTarget] = useState<AdminArtist | null>(null);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return artists.filter(
      (a) =>
        (show === "all" || a.status === show) &&
        words.every((w) =>
          `${a.name} ${a.city} ${a.discipline} ${a.slug}`
            .toLowerCase()
            .includes(w),
        ),
    );
  }, [artists, q, show]);

  const pausing = target?.status === "approved";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-64 flex-1">
          <span className="sr-only">Search artists</span>
          <Search
            aria-hidden
            size={17}
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink/45"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, city, practice…"
            className="h-11 w-full rounded-full border border-ink/20 bg-paper pr-4 pl-11 text-sm outline-none focus:border-ink/60"
          />
        </label>
        <div
          role="radiogroup"
          aria-label="Show"
          className="inline-flex rounded-full border border-ink/15 bg-paper p-1"
        >
          {(
            [
              ["all", "All"],
              ["approved", "Live"],
              ["suspended", "Paused"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={show === k}
              onClick={() => setShow(k)}
              className={cn(
                "h-8 rounded-full px-3.5 text-sm font-semibold",
                show === k ? "bg-ink text-paper" : "text-ink/60",
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <p
          role="status"
          className={cn(
            "mt-4 rounded-[0.5rem] px-4 py-3 text-sm",
            msg.ok ? "bg-pista/25" : "bg-madder/10 text-madder",
          )}
        >
          {msg.text}
        </p>
      )}

      <ul className="mt-6 divide-y divide-ink/10 rounded-[0.75rem] bg-paper ring-1 ring-ink/8">
        {list.length === 0 && (
          <li className="px-5 py-6 text-ink/55">No shops match.</li>
        )}
        {list.map((a) => (
          <li
            key={a.id}
            className="flex flex-wrap items-center gap-4 px-5 py-4"
          >
            <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-ink font-display text-paper">
              {a.avatarPath ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={publicStorageUrl("avatars", a.avatarPath)}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                a.name
                  .replace(/^Ustad\s+/i, "")
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <a
                  href={`/artists/${a.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold hover:underline"
                >
                  {a.name}
                </a>
                {a.status === "suspended" && (
                  <span className="rounded-full bg-madder/10 px-2 py-0.5 text-xs font-bold text-madder">
                    Paused
                  </span>
                )}
                {a.isSample && (
                  <span className="rounded-full bg-ink/[0.06] px-2 py-0.5 text-xs font-semibold text-ink/60">
                    Sample
                  </span>
                )}
              </span>
              <span className="block text-sm text-ink/60">
                {a.discipline} · {a.city} · {a.liveWorks} live of {a.totalWorks}{" "}
                works
              </span>
              {a.orders90 > 0 && (
                <span className="block text-xs text-ink/50">
                  {a.orders90} {a.orders90 === 1 ? "order" : "orders"} in 90 days
                  {a.declined90 > 0 && (
                    <span className="font-semibold text-madder">
                      {" "}· declined {a.declined90}
                    </span>
                  )}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                setTarget(a);
                setNote("");
              }}
              className={cn(
                "inline-flex h-9 items-center rounded-full border px-4 text-sm font-semibold transition-colors",
                a.status === "approved"
                  ? "border-madder/40 text-madder hover:border-madder"
                  : "border-[#2f5420]/50 text-[#2f5420] hover:border-[#2f5420]",
              )}
            >
              {a.status === "approved" ? "Pause shop" : "Restore shop"}
            </button>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={!!target}
        tone={pausing ? "danger" : "neutral"}
        title={
          pausing ? `Pause “${target?.name}”?` : `Restore “${target?.name}”?`
        }
        confirmLabel={pausing ? "Pause shop" : "Restore shop"}
        cancelLabel="Cancel"
        busy={busy}
        onCancel={() => setTarget(null)}
        onConfirm={() => {
          const t = target;
          if (!t) return;
          start(async () => {
            const r = await setShopStatus(
              t.id,
              pausing ? "suspended" : "approved",
              note,
            );
            setMsg({
              ok: !!r.ok,
              text: r.ok
                ? `${t.name}: ${r.message}`
                : (r.message ?? "Couldn't save."),
            });
            if (r.ok) setTarget(null);
          });
        }}
      >
        {pausing ? (
          <>
            <p>
              The shop and all its artworks disappear from the gallery until you
              restore it. Nothing is deleted.
            </p>
            <label className="mt-4 block">
              <span className="text-sm font-semibold text-ink">
                Reason (for the log)
              </span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 500))}
                rows={2}
                placeholder="e.g. Repeated complaints about late delivery"
                className="mt-2 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm text-ink outline-none focus:border-ink/60"
              />
            </label>
          </>
        ) : (
          <p>
            The shop and its live artworks appear in the gallery again straight
            away.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
