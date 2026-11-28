"use client";

import { useState, useTransition } from "react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { buyerIssueAction, confirmIssueReturn, decideIssue, respondIssue, type IssueResult } from "@/lib/actions/issue";
import type { Issue, IssueStatus } from "@/lib/data/issues";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/*
  ONE PROBLEM REPORT (Stage 11d), for the buyer, the artist or the admin.
  Shows the photos, the story so far and only the step that's possible now.
*/

const STATUS: Record<IssueStatus, { text: string; tone: string }> = {
  open: { text: "Waiting for the artist", tone: "bg-saffron/25" },
  disputed: { text: "Our team is reviewing", tone: "bg-indigo/15" },
  return_requested: { text: "Send it back", tone: "bg-saffron/25" },
  returning: { text: "On its way back", tone: "bg-indigo/15" },
  refunded: { text: "Refunded", tone: "bg-pista/40" },
  rejected: { text: "Not accepted", tone: "bg-ink/10" },
  withdrawn: { text: "Withdrawn", tone: "bg-ink/10" },
};

const COURIERS = ["TCS", "Leopards", "M&P", "PostEx", "Trax", "Call Courier", "Pakistan Post"];

export function IssuePanel({ issue: i, role }: { issue: Issue; role: "buyer" | "artist" | "admin" }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string>();
  const [mode, setMode] = useState<null | "disagree" | "agree" | "refund" | "reject" | "withdraw" | "received">(null);
  const [note, setNote] = useState("");
  const [courier, setCourier] = useState("TCS");
  const [tracking, setTracking] = useState("");

  function run(fn: () => Promise<IssueResult>) {
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMode(null);
        setNote("");
        setMessage(undefined);
      } else setMessage(r.message);
    });
  }

  const s = STATUS[i.status];
  const statusText =
    role === "artist" && i.status === "open"
      ? "Please respond"
      : role === "artist" && i.status === "return_requested"
        ? "Waiting for the buyer to send it"
        : role === "admin" && i.status === "disputed"
          ? "Needs your decision"
          : s.text;
  const refundWho = i.method === "cod" ? "the artist returns the cash to the buyer" : "we refund the online payment";

  return (
    <article className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-madder/25 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-xl">
          {i.reason === "damaged" ? "Arrived damaged" : "Not as described"}
          {role !== "buyer" && <span className="ml-2 text-sm font-sans text-ink/60">order {i.orderNumber}</span>}
        </p>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", s.tone)}>{statusText}</span>
      </div>
      {role !== "buyer" && (
        <p className="mt-1 text-sm text-ink/60">
          {i.itemTitles.join(", ")} · {formatPKR(i.orderTotal)} · {i.method === "cod" ? "Cash on Delivery" : "paid online"}
          {role === "admin" && ` · ${i.artistName}`}
        </p>
      )}
      <p className="mt-3 text-[0.9375rem] leading-relaxed whitespace-pre-line">{i.details}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {i.photos.map((src, n) => (
          <a key={n} href={src} target="_blank" rel="noreferrer" className="block size-24 rounded-[0.375rem] bg-mat-ivory p-1.5" aria-label={`Photo ${n + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- short-lived private link */}
            <img src={src} alt="" className="size-full object-contain" />
          </a>
        ))}
      </div>

      <ol className="mt-5 grid gap-2 border-l border-ink/15 pl-4 text-sm">
        {i.events.map((e, n) => (
          <li key={n}>
            <span className="font-semibold capitalize">{e.role === "admin" ? "Our team" : e.role}</span>
            <span className="text-ink/60"> · {when(e.at)}</span>
            <p className="text-ink/75">{e.body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-5 grid gap-3">
        {/* ---------- buyer ---------- */}
        {role === "buyer" && i.status === "return_requested" && (
          <div className="grid gap-3 rounded-[0.5rem] bg-ink/[0.03] p-4 sm:grid-cols-[11rem_1fr_auto] sm:items-end">
            <p className="text-sm sm:col-span-3">
              Pack the piece carefully and send it back to the artist (they&rsquo;ll share their address in the order notes or
              by phone). Then enter the tracking number. Refund: {formatPKR(i.orderTotal)} once it arrives.
            </p>
            <label className="text-sm font-semibold">
              Courier
              <select value={courier} onChange={(e) => setCourier(e.target.value)} className="mt-1.5 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-paper px-3 font-normal">
                {COURIERS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Tracking number
              <input value={tracking} onChange={(e) => setTracking(e.target.value.slice(0, 80))} className="mt-1.5 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-paper px-3 font-normal outline-none focus:border-ink/70" />
            </label>
            <Button disabled={pending || !tracking.trim()} onClick={() => run(() => buyerIssueAction(i.id, "returned", courier, tracking))}>
              {pending ? "Saving…" : "I've sent it"}
            </Button>
          </div>
        )}
        {role === "buyer" && i.status === "refunded" && (
          <p className="text-sm font-semibold text-[#3f6b2a]">Refunded {formatPKR(i.refundPkr ?? i.orderTotal)}: {refundWho}.</p>
        )}
        {role === "buyer" && ["open", "disputed", "return_requested"].includes(i.status) && (
          <button type="button" onClick={() => setMode("withdraw")} className="justify-self-start text-sm font-semibold text-ink/60 hover:text-ink">
            Withdraw the report
          </button>
        )}

        {/* ---------- artist ---------- */}
        {role === "artist" && i.status === "open" && (
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setMode("agree")} disabled={pending}>Agree: refund after return</Button>
            <Button variant="outline" onClick={() => setMode("disagree")} disabled={pending}>I disagree</Button>
          </div>
        )}
        {(role === "artist" || role === "admin") && i.status === "returning" && (
          <div>
            <p className="text-sm">
              Sent back with <span className="font-semibold">{i.returnCourier}</span> · tracking{" "}
              <span className="font-semibold select-all">{i.returnTracking}</span>
            </p>
            <Button className="mt-3" onClick={() => setMode("received")} disabled={pending}>
              The piece arrived back
            </Button>
          </div>
        )}

        {/* ---------- admin ---------- */}
        {role === "admin" && (i.status === "disputed" || i.status === "open") && (
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setMode("refund")} disabled={pending}>Refund after return</Button>
            <Button variant="outline" onClick={() => setMode("reject")} disabled={pending}>No refund</Button>
          </div>
        )}
        {message && !mode && <FormMessage>{message}</FormMessage>}
      </div>

      <ConfirmDialog
        open={!!mode}
        title={
          mode === "agree"
            ? "Agree to a refund?"
            : mode === "disagree"
              ? "Disagree with this report?"
              : mode === "refund"
                ? "Refund after return?"
                : mode === "reject"
                  ? "Decide no refund?"
                  : mode === "withdraw"
                    ? "Withdraw your report?"
                    : "Did the piece arrive back?"
        }
        confirmLabel={
          mode === "agree" ? "Agree" : mode === "disagree" ? "Send to our team" : mode === "refund" ? "Refund after return" : mode === "reject" ? "No refund" : mode === "withdraw" ? "Withdraw" : "Yes, refund the buyer"
        }
        cancelLabel="Back"
        tone={mode === "reject" || mode === "withdraw" ? "danger" : "neutral"}
        busy={pending}
        onCancel={() => setMode(null)}
        onConfirm={() =>
          run(() =>
            mode === "agree"
              ? respondIssue(i.id, true, note)
              : mode === "disagree"
                ? respondIssue(i.id, false, note)
                : mode === "refund"
                  ? decideIssue(i.id, "refund", note)
                  : mode === "reject"
                    ? decideIssue(i.id, "reject", note)
                    : mode === "withdraw"
                      ? buyerIssueAction(i.id, "withdraw")
                      : confirmIssueReturn(i.id),
          )
        }
      >
        <p>
          {mode === "agree" && `The buyer sends the piece back; when it arrives, ${refundWho} (${formatPKR(i.orderTotal)}).`}
          {mode === "disagree" && "Our team looks at both sides and decides. Please explain why."}
          {mode === "refund" && `The buyer sends it back; when it arrives, ${refundWho}. Both sides see your note.`}
          {mode === "reject" && "The report is closed without a refund. Both sides see your note."}
          {mode === "withdraw" && "The report is closed and nothing changes."}
          {mode === "received" && `This records a full refund of ${formatPKR(i.orderTotal)}: ${refundWho}.`}
        </p>
        {(mode === "agree" || mode === "disagree" || mode === "refund" || mode === "reject") && (
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 1000))}
            rows={3}
            placeholder={mode === "agree" ? "A note for the buyer (optional), e.g. your return address" : "Your note"}
            className="mt-4 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-ink/70"
          />
        )}
        {message && <p className="mt-2 text-sm text-madder">{message}</p>}
      </ConfirmDialog>
    </article>
  );
}

function when(iso: string) {
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" }).format(
    new Date(iso),
  );
}
