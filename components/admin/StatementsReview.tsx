"use client";

import { useState, useTransition } from "react";
import { FormMessage } from "@/components/account/FormBits";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { decideCommission } from "@/lib/actions/commission";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/*
  ADMIN · COMMISSION (Stage 10d). Payments artists say they've sent come
  first: check your Easypaisa / payment link for the reference, then
  "Payment received" or "Not found" (with a note for the artist). Unpaid
  statements can be given more time or waived.
*/

export interface AdminStatementRow {
  id: string;
  monthLabel: string;
  dueLabel: string;
  dueDate: string;
  commission: number;
  codOrders: number;
  codSales: number;
  status: "open" | "submitted" | "settled" | "waived";
  daysLate: number;
  paidMethod: string | null;
  paidReference: string | null;
  adminNote: string | null;
  artist: { name: string; slug: string; codBlocked: boolean; paused: boolean };
}

const METHOD: Record<string, string> = {
  easypaisa: "Easypaisa",
  online_link: "Payment link",
  bank: "Bank transfer",
  other: "Other",
};

type Mode = null | "not_found" | "waived" | "extend";

export function StatementsReview({ rows }: { rows: AdminStatementRow[] }) {
  const [filter, setFilter] = useState<"todo" | "all">("todo");
  const shown = filter === "todo" ? rows.filter((r) => r.status === "open" || r.status === "submitted") : rows;
  return (
    <div>
      <div className="mb-5 flex gap-2">
        {(["todo", "all"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={cn(
              "h-10 rounded-full px-4 text-sm font-semibold",
              filter === f ? "bg-ink text-paper" : "bg-paper text-ink/70 ring-1 ring-ink/10",
            )}
          >
            {f === "todo" ? "To check & unpaid" : "All statements"}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="rounded-[0.75rem] bg-paper px-5 py-8 text-center text-ink/60 ring-1 ring-ink/8">
          Nothing to do. Statements appear on the 1st of each month for artists with delivered Cash on Delivery orders.
        </p>
      ) : (
        <ul className="grid gap-4">
          {shown.map((r) => (
            <Row key={r.id} r={r} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Row({ r }: { r: AdminStatementRow }) {
  const [mode, setMode] = useState<Mode>(null);
  const [note, setNote] = useState("");
  const [newDue, setNewDue] = useState("");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  function decide(decision: "settled" | "not_found" | "waived" | "extend") {
    start(async () => {
      const res = await decideCommission({ statementId: r.id, decision, note, newDue });
      if (res.ok) {
        setMode(null);
        setMessage(undefined);
      } else setMessage(res.message);
    });
  }

  const state =
    r.status === "submitted"
      ? { text: "Check payment", tone: "bg-indigo/15" }
      : r.status === "settled"
        ? { text: "Paid", tone: "bg-pista/40" }
        : r.status === "waived"
          ? { text: "Waived", tone: "bg-ink/10" }
          : r.daysLate > 0
            ? { text: `${r.daysLate} days late`, tone: "bg-madder/15 text-madder" }
            : { text: `Due ${r.dueLabel}`, tone: "bg-saffron/25" };

  return (
    <li className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex flex-wrap items-center gap-2">
            <TransitionLink href={`/artists/${r.artist.slug}`} className="font-display text-xl hover:underline">
              {r.artist.name}
            </TransitionLink>
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", state.tone)}>{state.text}</span>
            {r.artist.paused && <span className="rounded-full bg-madder/15 px-2.5 py-0.5 text-xs font-semibold text-madder">Shop paused</span>}
            {!r.artist.paused && r.artist.codBlocked && (
              <span className="rounded-full bg-madder/10 px-2.5 py-0.5 text-xs font-semibold text-madder">COD off</span>
            )}
          </p>
          <p className="mt-1 text-sm text-ink/60">
            {r.monthLabel} · {r.codOrders} COD {r.codOrders === 1 ? "order" : "orders"} · sales {formatPKR(r.codSales)} · due{" "}
            {r.dueLabel}
          </p>
          {r.status === "submitted" && (
            <p className="mt-2 text-sm">
              Paid with <span className="font-semibold">{METHOD[r.paidMethod ?? ""] ?? r.paidMethod}</span> · reference{" "}
              <span className="font-semibold select-all">{r.paidReference}</span>
            </p>
          )}
          {r.adminNote && <p className="mt-1 text-sm text-ink/55">Note: {r.adminNote}</p>}
        </div>
        <p className="font-display text-2xl tabular-nums">{formatPKR(r.commission)}</p>
      </div>

      {(r.status === "open" || r.status === "submitted") && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-ink/10 pt-4">
          <Button onClick={() => decide("settled")} disabled={pending}>
            {pending ? "Saving…" : "Payment received"}
          </Button>
          {r.status === "submitted" && (
            <Button variant="outline" onClick={() => setMode("not_found")} disabled={pending}>
              Not found
            </Button>
          )}
          <Button variant="outline" onClick={() => setMode("extend")} disabled={pending}>
            More time
          </Button>
          <Button variant="outline" onClick={() => setMode("waived")} disabled={pending}>
            Waive
          </Button>
        </div>
      )}
      {message && !mode && (
        <div className="mt-3">
          <FormMessage>{message}</FormMessage>
        </div>
      )}

      <ConfirmDialog
        open={mode === "not_found"}
        title="Payment not found?"
        confirmLabel="Send back to the artist"
        cancelLabel="Back"
        tone="neutral"
        busy={pending}
        onCancel={() => setMode(null)}
        onConfirm={() => decide("not_found")}
      >
        <p>The statement goes back to unpaid and the artist sees your note.</p>
        <NoteInput value={note} onChange={setNote} placeholder="e.g. No Easypaisa payment with that ID. Please check the number." />
        {message && <p className="mt-2 text-sm text-madder">{message}</p>}
      </ConfirmDialog>

      <ConfirmDialog
        open={mode === "waived"}
        title={`Waive ${formatPKR(r.commission)}?`}
        confirmLabel="Waive it"
        cancelLabel="Back"
        busy={pending}
        onCancel={() => setMode(null)}
        onConfirm={() => decide("waived")}
      >
        <p>The artist won&rsquo;t need to pay this statement. Any late-payment limits lift.</p>
        <NoteInput value={note} onChange={setNote} placeholder="Reason (kept in the activity log)" />
        {message && <p className="mt-2 text-sm text-madder">{message}</p>}
      </ConfirmDialog>

      <ConfirmDialog
        open={mode === "extend"}
        title="Give more time to pay"
        confirmLabel="Save new due date"
        cancelLabel="Back"
        tone="neutral"
        busy={pending}
        onCancel={() => setMode(null)}
        onConfirm={() => decide("extend")}
      >
        <p>The late rules count from the new date.</p>
        <label className="mt-4 block text-sm font-semibold text-ink">
          New due date
          <input
            type="date"
            value={newDue}
            min={r.dueDate}
            onChange={(e) => setNewDue(e.target.value)}
            className="mt-2 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 font-normal"
          />
        </label>
        <NoteInput value={note} onChange={setNote} placeholder="Note (optional)" />
        {message && <p className="mt-2 text-sm text-madder">{message}</p>}
      </ConfirmDialog>
    </li>
  );
}

function NoteInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value.slice(0, 300))}
      placeholder={placeholder}
      rows={2}
      className="mt-4 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-ink/70"
    />
  );
}
