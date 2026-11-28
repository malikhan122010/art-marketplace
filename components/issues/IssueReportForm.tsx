"use client";

import { useState, useTransition } from "react";
import { AlertTriangle } from "lucide-react";
import { FormMessage } from "@/components/account/FormBits";
import { PhotoPicker } from "@/components/custom/PhotoPicker";
import { Button } from "@/components/ui/Button";
import { reportIssue } from "@/lib/actions/issue";
import { cn } from "@/lib/cn";

/*
  REPORT A PROBLEM (Stage 11d, D10). Only for "damaged" or "not as
  described", within 3 days of delivery, with at least one photo.
*/
export function IssueReportForm({ orderId, hoursLeft }: { orderId: string; hoursLeft: number }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<"damaged" | "not_as_described" | null>(null);
  const [details, setDetails] = useState("");
  const [photos, setPhotos] = useState<{ path: string; preview: string }[]>([]);
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
          <AlertTriangle size={15} aria-hidden /> Report a problem
        </button>
        <span className="text-xs text-ink/60">
          Damaged or not as described? You can report it for {hoursLeft > 24 ? `${Math.floor(hoursLeft / 24)} more day${hoursLeft >= 48 ? "s" : ""}` : `${hoursLeft} more hours`}.
        </span>
      </div>
    );
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return setMessage("Please choose what went wrong.");
    start(async () => {
      const r = await reportIssue({ orderId, reason, details, photos: photos.map((p) => p.path) });
      if (!r.ok) setMessage(r.message);
    });
  }

  return (
    <form onSubmit={send} className="grid gap-4 rounded-[0.625rem] bg-ink/[0.03] p-4 sm:p-5">
      <p className="font-semibold">What went wrong?</p>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="What went wrong">
        {(
          [
            { v: "damaged", t: "It arrived damaged", d: "Broken, torn, dented or scratched in transit." },
            { v: "not_as_described", t: "It's not as described", d: "Clearly different from the photos or description." },
          ] as const
        ).map((o) => (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={reason === o.v}
            onClick={() => setReason(o.v)}
            className={cn("rounded-[0.625rem] border bg-paper p-4 text-left", reason === o.v ? "border-ink" : "border-ink/15")}
          >
            <span className="font-semibold">{o.t}</span>
            <span className="mt-1 block text-sm text-ink/60">{o.d}</span>
          </button>
        ))}
      </div>
      <label className="block">
        <span className="text-sm font-semibold">Tell us more</span>
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value.slice(0, 1500))}
          rows={4}
          placeholder="What exactly is wrong? Was the packaging damaged too?"
          className="mt-2 w-full rounded-[0.5rem] border border-ink/20 bg-paper px-4 py-3 text-[0.9375rem] outline-none focus:border-ink/70"
        />
      </label>
      <div>
        <p className="text-sm font-semibold">Photos of the problem (1 to 4)</p>
        <p className="mt-1 text-sm text-ink/60">Include the packaging if it was damaged. Only you, the artist and our team can see them.</p>
        <div className="mt-3">
          <PhotoPicker max={4} value={photos} onChange={setPhotos} onError={setMessage} label="Add photos" bucket="issue-photos" folder="issues" />
        </div>
      </div>
      <p className="text-sm text-ink/60">
        Please keep the piece and its packaging. If the report is accepted you send it back and get a full refund once it
        arrives. Change-of-mind returns aren&rsquo;t possible.
      </p>
      {message && <FormMessage>{message}</FormMessage>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending || !photos.length}>
          {pending ? "Sending…" : "Send report"}
        </Button>
        <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
