"use client";

import { useMemo, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { setCuration, takeDownArtwork } from "@/lib/actions/admin";
import type { AdminArtwork } from "@/lib/data/admin";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

/*
  Every live artwork (Stage 9): choose the homepage "Featured" and
  "Trending" pieces (positions 1–3), or take a piece down with a note the
  artist will see. Artwork is always shown whole on its mat.
*/

function PositionSelect({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-ink/60">{label}</span>
      <select
        value={value ?? ""}
        disabled={disabled}
        onChange={(e) =>
          onChange(e.target.value ? Number(e.target.value) : null)
        }
        className={cn(
          "h-9 rounded-full border bg-paper px-3 text-sm font-semibold disabled:opacity-50",
          value ? "border-saffron bg-saffron/15" : "border-ink/20",
        )}
      >
        <option value="">—</option>
        <option value="1">1st</option>
        <option value="2">2nd</option>
        <option value="3">3rd</option>
      </select>
    </label>
  );
}

export function ArtworksCuration({
  artworks,
  worldNames,
}: {
  artworks: AdminArtwork[];
  worldNames: Record<string, string>;
}) {
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, start] = useTransition();
  const [down, setDown] = useState<AdminArtwork | null>(null);
  const [note, setNote] = useState("");

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return artworks.filter((a) =>
      words.every((w) =>
        `${a.title} ${a.artistName} ${a.category}`.toLowerCase().includes(w),
      ),
    );
  }, [artworks, q]);

  const picks = (key: "featuredRank" | "trendingRank") =>
    [1, 2, 3].map((n) => artworks.find((a) => a[key] === n)?.title ?? "—");

  function save(
    a: AdminArtwork,
    featured: number | null,
    trending: number | null,
  ) {
    setBusyId(a.id);
    start(async () => {
      const r = await setCuration(a.id, featured, trending);
      setBusyId(null);
      setMsg(
        r.ok
          ? { ok: true, text: `Homepage updated: “${a.title}”.` }
          : { ok: false, text: r.message ?? "Couldn't save." },
      );
    });
  }

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ["Featured on the homepage", "featuredRank"],
            ["Trending on the homepage", "trendingRank"],
          ] as const
        ).map(([title, key]) => (
          <div
            key={key}
            className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8"
          >
            <p className="text-eyebrow text-ink/50">{title}</p>
            <ol className="mt-2 grid gap-1 text-sm">
              {picks(key).map((t, i) => (
                <li key={i}>
                  <span className="text-ink/45">{i + 1}.</span>{" "}
                  <span className={t === "—" ? "text-ink/40" : "font-semibold"}>
                    {t}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>

      <label className="relative mt-8 block max-w-md">
        <span className="sr-only">Search artworks</span>
        <Search
          aria-hidden
          size={17}
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink/45"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search title, artist, world…"
          className="h-11 w-full rounded-full border border-ink/20 bg-paper pr-4 pl-11 text-sm outline-none focus:border-ink/60"
        />
      </label>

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

      <ul className="mt-6 grid gap-3">
        {list.length === 0 && (
          <li className="rounded-[0.75rem] bg-paper p-6 text-ink/55 ring-1 ring-ink/8">
            No artworks match.
          </li>
        )}
        {list.map((a) => (
          <li
            key={a.id}
            className="flex flex-wrap items-center gap-4 rounded-[0.75rem] bg-paper p-4 ring-1 ring-ink/8"
          >
            <span
              className={cn(
                "grid size-20 shrink-0 place-items-center rounded-[0.375rem] p-1.5",
                a.mat === "charcoal"
                  ? "bg-mat-charcoal"
                  : a.mat === "stone"
                    ? "bg-mat-stone"
                    : "bg-mat-ivory",
              )}
            >
              {a.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={a.image.src}
                  alt=""
                  className="max-h-full max-w-full object-contain"
                />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <a
                href={`/artwork/${a.slug}`}
                target="_blank"
                rel="noreferrer"
                className="font-display text-lg hover:underline"
              >
                {a.title}
              </a>
              <span className="block text-sm text-ink/60">
                {a.artistName} · {worldNames[a.category] ?? a.category} ·{" "}
                {formatPKR(a.pricePKR)}
                {a.isSample ? " · sample" : ""}
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-3">
              <PositionSelect
                label="Featured"
                value={a.featuredRank}
                disabled={busyId === a.id}
                onChange={(v) => save(a, v, a.trendingRank)}
              />
              <PositionSelect
                label="Trending"
                value={a.trendingRank}
                disabled={busyId === a.id}
                onChange={(v) => save(a, a.featuredRank, v)}
              />
              <button
                type="button"
                onClick={() => {
                  setDown(a);
                  setNote("");
                }}
                className="inline-flex h-9 items-center rounded-full border border-madder/40 px-4 text-sm font-semibold text-madder hover:border-madder"
              >
                Take down
              </button>
            </span>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={!!down}
        title={`Take down “${down?.title}”?`}
        confirmLabel="Take it down"
        cancelLabel="Cancel"
        busy={busyId === down?.id}
        onCancel={() => setDown(null)}
        onConfirm={() => {
          const t = down;
          if (!t) return;
          setBusyId(t.id);
          start(async () => {
            const r = await takeDownArtwork(t.id, note);
            setBusyId(null);
            setMsg({
              ok: !!r.ok,
              text: r.ok
                ? `“${t.title}”: ${r.message}`
                : (r.message ?? "Couldn't take it down."),
            });
            if (r.ok) setDown(null);
          });
        }}
      >
        <p>
          It leaves the gallery straight away. The artist sees your note and can
          fix the listing and send it again.
        </p>
        <label className="mt-4 block">
          <span className="text-sm font-semibold text-ink">
            Note to the artist
          </span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 1000))}
            rows={2}
            placeholder="e.g. A buyer reported the colours are very different from the photos."
            className="mt-2 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm text-ink outline-none focus:border-ink/60"
          />
        </label>
      </ConfirmDialog>
    </div>
  );
}
