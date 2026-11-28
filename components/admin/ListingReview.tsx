"use client";

import { useActionState, useCallback, useRef, useState } from "react";
import { decideArtwork, type AdminResult } from "@/lib/actions/admin";
import type { ListingItem } from "@/lib/data/admin-review";
import { LISTING_REASONS } from "@/lib/listing-reasons";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

/*
  One artwork listing, as the admin reviews it (Stage 8c, D38): every photo
  shown whole on its mat, the details, and the decision: approve / send back
  with reasons / reject (items never allowed in the gallery).
*/

const CRAFTS: Record<string, string> = {
  woodwork: "Woodwork",
  pottery: "Pottery",
  embroidery: "Embroidery",
  resin: "Resin",
  paper: "Paper & cardboard",
};
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export function ListingReview({
  item,
  worldNames,
}: {
  item: ListingItem;
  worldNames: Record<string, string>;
}) {
  const [state, action, pending] = useActionState<AdminResult, FormData>(
    decideArtwork,
    {},
  );
  const [reasons, setReasons] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [askReject, setAskReject] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const rejectSubmit = useRef<HTMLButtonElement>(null);
  const closeReject = useCallback(() => setAskReject(false), []);
  const mat =
    item.mat === "charcoal"
      ? "bg-mat-charcoal"
      : item.mat === "stone"
        ? "bg-mat-stone"
        : "bg-mat-ivory";

  const facts: [string, string][] = [
    ["World", worldNames[item.category] ?? item.category],
    ...(item.craft
      ? ([["Craft", CRAFTS[item.craft] ?? item.craft]] as [string, string][])
      : []),
    [
      "Kind",
      item.kind === "original"
        ? "Original"
        : item.kind === "print"
          ? "Signed print"
          : "Handmade",
    ],
    ["Medium", item.medium],
    ["Size", item.dimensions],
    ["Year", item.year ? String(item.year) : "—"],
    ["Materials", item.materials.join(", ") || "—"],
    ["Price", formatPKR(item.pricePKR)],
    ["Stock", String(item.quantity)],
    ["Shipping", item.shippingFeePKR ? formatPKR(item.shippingFeePKR) : "Free"],
    ["Ships within", item.dispatchDays],
    ["COD", item.codAvailable ? "Yes" : "No"],
    ["Framing", item.framing ?? "—"],
  ];

  return (
    <article className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl">{item.title}</h3>
          <p className="mt-1 text-sm text-ink/60">
            by{" "}
            <a
              href={`/artists/${item.artistSlug}`}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              {item.artistName}
            </a>
            {item.submittedAt ? ` · sent ${fmt(item.submittedAt)}` : ""}
          </p>
        </div>
        {item.wasLive && (
          <span className="rounded-full bg-indigo/10 px-3 py-1 text-xs font-bold text-indigo">
            Edited after going live
          </span>
        )}
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {item.images.map((img, i) => (
            <a
              key={img.src}
              href={img.src}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "relative grid aspect-square place-items-center rounded-[0.5rem] p-2",
                mat,
                i === 0 && "col-span-2 row-span-2 p-4",
              )}
              aria-label={`Photo ${i + 1} (opens full size)`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.src}
                alt=""
                className="max-h-full max-w-full object-contain"
              />
              {i === 0 && (
                <span className="absolute top-2 left-2 rounded-full bg-saffron px-2 py-0.5 text-[0.6875rem] font-bold">
                  Main
                </span>
              )}
            </a>
          ))}
        </div>
        <div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            {facts.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-ink/55">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-eyebrow mt-5 text-ink/50">Description</p>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed whitespace-pre-line">
            {item.description || "—"}
          </p>
          {item.process && (
            <>
              <p className="text-eyebrow mt-4 text-ink/50">How it was made</p>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed whitespace-pre-line text-ink/80">
                {item.process}
              </p>
            </>
          )}
        </div>
      </div>

      <form
        ref={form}
        action={action}
        className="mt-8 border-t border-ink/10 pt-6"
      >
        <input type="hidden" name="artworkId" value={item.id} />
        {state.ok ? (
          <p
            role="status"
            className="rounded-[0.5rem] bg-pista/25 px-4 py-3 text-sm font-semibold"
          >
            {state.message}
          </p>
        ) : (
          <>
            <fieldset>
              <legend className="text-sm font-semibold">
                If something needs fixing, tick what&rsquo;s wrong
              </legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {LISTING_REASONS.map((r) => {
                  const on = reasons.includes(r.key);
                  return (
                    <label
                      key={r.key}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-[0.5rem] border px-3 py-2.5 text-sm transition-colors",
                        on
                          ? "border-saffron bg-saffron/15"
                          : "border-ink/12 hover:border-ink/40",
                      )}
                    >
                      <input
                        type="checkbox"
                        name="reasons"
                        value={r.key}
                        checked={on}
                        onChange={() =>
                          setReasons((rs) =>
                            on ? rs.filter((x) => x !== r.key) : [...rs, r.key],
                          )
                        }
                        className="mt-0.5 size-4 shrink-0 accent-ink"
                      />
                      <span>{r.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <label className="mt-5 block">
              <span className="text-sm font-semibold">Note to the artist</span>
              <span className="ml-2 text-sm text-ink/55">
                (optional; shown to them)
              </span>
              <textarea
                name="note"
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 1000))}
                rows={2}
                placeholder="e.g. Please add a close-up of the brushwork."
                className="mt-2 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-4 py-3 text-[0.9375rem] outline-none focus:border-ink/70"
              />
            </label>
            {state.message && (
              <p role="alert" className="mt-3 text-sm text-madder">
                {state.message}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="submit"
                name="decision"
                value="approve"
                disabled={pending || reasons.length > 0}
                title={
                  reasons.length > 0
                    ? "Untick the reasons to approve"
                    : undefined
                }
                className="inline-flex h-11 items-center rounded-full bg-[#2f5420] px-6 text-sm font-semibold text-paper transition-opacity disabled:opacity-40"
              >
                Approve
              </button>
              <button
                type="submit"
                name="decision"
                value="changes"
                disabled={
                  pending || (reasons.length === 0 && note.trim().length < 5)
                }
                className="inline-flex h-11 items-center rounded-full bg-saffron px-6 text-sm font-semibold text-ink disabled:opacity-40"
              >
                Send back for changes
                {reasons.length > 0 ? ` (${reasons.length})` : ""}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => setAskReject(true)}
                className="inline-flex h-11 items-center rounded-full border border-madder/50 px-6 text-sm font-semibold text-madder disabled:opacity-40"
              >
                Not allowed
              </button>
              <button
                ref={rejectSubmit}
                type="submit"
                name="decision"
                value="reject"
                hidden
                tabIndex={-1}
                aria-hidden
              />
            </div>
          </>
        )}
      </form>

      <ConfirmDialog
        open={askReject}
        title={`Mark “${item.title}” as not allowed?`}
        confirmLabel="Yes, not allowed"
        cancelLabel="Keep reviewing"
        busy={pending}
        onCancel={closeReject}
        onConfirm={() => {
          setAskReject(false);
          form.current?.requestSubmit(rejectSubmit.current);
        }}
      >
        <p>
          Use this for items that can never be sold here (not the artist&rsquo;s
          own work, mass-produced, or against our rules). {item.artistName}{" "}
          won&rsquo;t be able to edit or resend this listing.
        </p>
        <p className="mt-3 text-sm text-ink/55">
          If it can be fixed (photos, details, price…), choose &ldquo;Keep
          reviewing&rdquo; and send it back instead.
        </p>
      </ConfirmDialog>
    </article>
  );
}
