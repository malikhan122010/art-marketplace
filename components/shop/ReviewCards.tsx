"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { EyeOff, Eye, MessageSquareReply } from "lucide-react";
import { FormMessage } from "@/components/account/FormBits";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { replyToReview, setReviewVisibility } from "@/lib/actions/review";
import type { ReviewRow } from "@/lib/data/reviews";
import { cn } from "@/lib/cn";

/*
  Review cards for the artist (reply once) and the admin (hide / show).
  Stage 11b.
*/

export function ReviewCards({ rows, mode }: { rows: ReviewRow[]; mode: "artist" | "admin" }) {
  if (!rows.length) {
    return (
      <p className="rounded-[0.75rem] bg-paper px-5 py-10 text-center text-ink/60 ring-1 ring-ink/8">
        No reviews yet. Buyers can review a piece once it&rsquo;s delivered.
      </p>
    );
  }
  return (
    <ul className="grid gap-4">
      {rows.map((r) => (
        <Card key={r.id} r={r} mode={mode} />
      ))}
    </ul>
  );
}

function Card({ r, mode }: { r: ReviewRow; mode: "artist" | "admin" }) {
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState("");
  const [hiding, setHiding] = useState(false);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  function sendReply() {
    start(async () => {
      const res = await replyToReview(r.id, reply);
      if (res.ok) setReplying(false);
      else setMessage(res.message);
    });
  }
  function visibility(visible: boolean) {
    start(async () => {
      const res = await setReviewVisibility(r.id, visible, reason);
      if (res.ok) setHiding(false);
      else setMessage(res.message);
    });
  }

  return (
    <li className={cn("rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6", r.status === "hidden" && "opacity-75")}>
      <div className="flex gap-4">
        <TransitionLink href={`/artwork/${r.artworkSlug}`} className="relative size-16 shrink-0 rounded-[0.375rem] bg-mat-ivory p-1.5" aria-label={r.artworkTitle}>
          {r.artworkImage && (
            <span className="relative block size-full">
              <Image src={r.artworkImage} alt="" fill sizes="64px" className="object-contain" />
            </span>
          )}
        </TransitionLink>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#c98a1b]" aria-label={`${r.rating} out of 5 stars`}>
              {"★".repeat(r.rating)}
              <span className="text-ink/15">{"★".repeat(5 - r.rating)}</span>
            </span>
            {r.status === "hidden" && (
              <span className="rounded-full bg-madder/15 px-2.5 py-0.5 text-xs font-semibold text-madder">Hidden</span>
            )}
          </div>
          <p className="mt-1 text-sm text-ink/60">
            {r.name}
            {r.city ? `, ${r.city}` : ""} · {r.date} · on <span className="italic">{r.artworkTitle}</span>
            {mode === "admin" && ` by ${r.artistName}`}
          </p>
          <p className="mt-3 text-[0.9375rem] leading-relaxed">{r.text}</p>
          {r.photo && (
            <a href={r.photo} target="_blank" rel="noreferrer" className="mt-3 block w-28 rounded-[0.25rem] bg-mat-ivory p-1">
              <span className="relative block aspect-square">
                <Image src={r.photo} alt="Buyer's photo" fill sizes="112px" className="object-contain" />
              </span>
            </a>
          )}
          {r.status === "hidden" && r.hiddenReason && <p className="mt-2 text-sm text-madder">Hidden because: {r.hiddenReason}</p>}
          {r.reply && (
            <div className="mt-4 border-l-2 border-ink/15 pl-4 text-sm">
              <p className="font-semibold">{mode === "artist" ? "Your reply" : `Reply from ${r.artistName}`}</p>
              <p className="mt-1 leading-relaxed text-ink/70">{r.reply}</p>
            </div>
          )}

          {mode === "artist" && !r.reply && r.status === "visible" && (
            replying ? (
              <div className="mt-4 grid gap-3">
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value.slice(0, 600))}
                  rows={3}
                  placeholder="Thank the buyer, or answer a question. You can reply once."
                  className="w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-ink/70"
                />
                <div className="flex gap-2">
                  <Button onClick={sendReply} disabled={pending || reply.trim().length < 2}>
                    {pending ? "Sending…" : "Post reply"}
                  </Button>
                  <Button variant="outline" onClick={() => setReplying(false)} disabled={pending}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setReplying(true)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
                <MessageSquareReply size={15} aria-hidden /> Reply
              </button>
            )
          )}

          {mode === "admin" && (
            <div className="mt-4">
              {r.status === "visible" ? (
                <Button variant="outline" onClick={() => setHiding(true)} disabled={pending}>
                  <EyeOff size={16} aria-hidden /> Hide
                </Button>
              ) : (
                <Button variant="outline" onClick={() => visibility(true)} disabled={pending}>
                  <Eye size={16} aria-hidden /> Show again
                </Button>
              )}
            </div>
          )}
          {message && !hiding && (
            <div className="mt-3">
              <FormMessage>{message}</FormMessage>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={hiding}
        title="Hide this review?"
        confirmLabel="Hide review"
        cancelLabel="Keep it"
        busy={pending}
        onCancel={() => setHiding(false)}
        onConfirm={() => visibility(false)}
      >
        <p>It disappears from the gallery. The buyer sees your reason and can edit their review.</p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value.slice(0, 300))}
          rows={2}
          placeholder="e.g. Contains personal phone numbers / abusive language"
          className="mt-4 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-ink/70"
        />
        {message && <p className="mt-2 text-sm text-madder">{message}</p>}
      </ConfirmDialog>
    </li>
  );
}
