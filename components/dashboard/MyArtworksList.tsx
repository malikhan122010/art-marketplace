"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { removeArtwork } from "@/lib/actions/artwork";
import type { MyArtwork } from "@/lib/data/my-artworks";
import { listingReasonsFor } from "@/lib/listing-reasons";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/* The artist's own listings, with status and what to fix (Stage 8c). */

const STATUS: Record<string, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-ink/[0.07] text-ink/70" },
  pending_review: { label: "In review", cls: "bg-indigo/10 text-indigo" },
  changes_requested: {
    label: "Needs changes",
    cls: "bg-saffron/25 text-[#7a4a06]",
  },
  published: { label: "Live", cls: "bg-pista/30 text-[#2f5420]" },
  rejected: { label: "Not allowed", cls: "bg-madder/10 text-madder" },
  sold: { label: "Sold", cls: "bg-ink text-paper" },
};

export function MyArtworksList({
  items,
  worldNames,
}: {
  items: MyArtwork[];
  worldNames: Record<string, string>;
}) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<MyArtwork | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, start] = useTransition();

  return (
    <>
      {msg && (
        <p
          role="status"
          className="mb-4 rounded-[0.5rem] bg-pista/25 px-4 py-3 text-sm"
        >
          {msg}
        </p>
      )}
      <ul className="grid gap-4">
        {items.map((a) => {
          const s = STATUS[a.status] ?? STATUS.draft;
          const reasons = listingReasonsFor(a.review_reasons);
          const main = a.images[0];
          return (
            <li
              key={a.id}
              className="rounded-[0.75rem] bg-paper p-4 ring-1 ring-ink/8 sm:p-5"
            >
              <div className="flex gap-4 sm:gap-5">
                <div
                  className={cn(
                    "grid size-24 shrink-0 place-items-center rounded-[0.375rem] p-2 sm:size-28",
                    a.mat === "charcoal"
                      ? "bg-mat-charcoal"
                      : a.mat === "stone"
                        ? "bg-mat-stone"
                        : "bg-mat-ivory",
                  )}
                >
                  {main ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={main.src}
                      alt=""
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-ink/60">No photo</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-bold",
                        s.cls,
                      )}
                    >
                      {s.label}
                    </span>
                    <span className="text-xs text-ink/60">
                      {worldNames[a.category_slug] ?? a.category_slug}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate font-display text-xl">
                    {a.title || "Untitled draft"}
                  </p>
                  <p className="text-sm text-ink/60">
                    {formatPKR(a.price_pkr)} ·{" "}
                    {a.kind === "original"
                      ? "Original"
                      : a.kind === "print"
                        ? `Print · ${a.quantity} left`
                        : `Handmade · ${a.quantity} left`}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
                    {!["rejected", "sold"].includes(a.status) && (
                      <TransitionLink
                        href={`/dashboard/artworks/${a.id}`}
                        className="underline underline-offset-4"
                      >
                        {a.status === "changes_requested"
                          ? "Fix and resend"
                          : "Edit"}
                      </TransitionLink>
                    )}
                    {a.status === "published" && (
                      <a
                        href={`/artwork/${a.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-4"
                      >
                        View live ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirm(a)}
                      className="text-ink/60 underline underline-offset-4 hover:text-ink"
                    >
                      {a.status === "draft" ? "Delete" : "Remove"}
                    </button>
                  </div>
                </div>
              </div>
              {(a.status === "changes_requested" || a.status === "rejected") &&
                (reasons.length > 0 || a.review_note) && (
                  <div className="mt-4 rounded-[0.5rem] bg-saffron/15 p-4 text-sm ring-1 ring-saffron/40">
                    <p className="font-semibold">
                      {a.status === "rejected"
                        ? "Why this can't be listed:"
                        : "Please fix, then send it again:"}
                    </p>
                    <ul className="mt-2 grid gap-2">
                      {reasons.map((r) => (
                        <li key={r.key}>
                          <span className="font-semibold">{r.label}.</span>{" "}
                          <span className="text-ink/70">{r.fix}</span>
                        </li>
                      ))}
                    </ul>
                    {a.review_note && (
                      <p className="mt-2 whitespace-pre-line text-ink/80">
                        Note: {a.review_note}
                      </p>
                    )}
                  </div>
                )}
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={!!confirm}
        title={
          confirm?.status === "draft"
            ? `Delete “${confirm?.title || "this draft"}”?`
            : `Remove “${confirm?.title}” from the gallery?`
        }
        confirmLabel={
          confirm?.status === "draft" ? "Yes, delete" : "Yes, remove"
        }
        cancelLabel="Keep it"
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const target = confirm;
          if (!target) return;
          start(async () => {
            const r = await removeArtwork(target.id);
            setConfirm(null);
            setMsg(r.message ?? null);
            router.refresh();
          });
        }}
      >
        <p>
          {confirm?.status === "draft"
            ? "The draft and its photos will be deleted. This can't be undone."
            : "It will no longer be shown or sold. Past orders stay in your records."}
        </p>
      </ConfirmDialog>
    </>
  );
}
