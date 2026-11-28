"use client";

import { useState, useTransition } from "react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { submitCommission } from "@/lib/actions/commission";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/*
  One monthly statement for the artist (Stage 10d): what they owe for that
  month's delivered Cash on Delivery orders, and the "I've paid" form.
*/

export interface StatementCardData {
  id: string;
  monthLabel: string;
  dueLabel: string;
  codOrders: number;
  codSales: number;
  commission: number;
  status: "open" | "submitted" | "settled" | "waived";
  daysLate: number;
  paidReference: string | null;
  adminNote: string | null;
}

const METHODS = [
  { value: "easypaisa", label: "Easypaisa" },
  { value: "online_link", label: "Online payment link" },
  { value: "bank", label: "Bank transfer" },
  { value: "other", label: "Other" },
];

export function StatementCard({ s, rateLabel }: { s: StatementCardData; rateLabel: string }) {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState("easypaisa");
  const [reference, setReference] = useState("");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  function send(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await submitCommission({ statementId: s.id, method, reference });
      if (r.ok) setOpen(false);
      else setMessage(r.message);
    });
  }

  const badge =
    s.status === "settled"
      ? { text: "Paid · thank you", tone: "bg-pista/40" }
      : s.status === "waived"
        ? { text: "Waived", tone: "bg-ink/10" }
        : s.status === "submitted"
          ? { text: "Payment being checked", tone: "bg-indigo/15" }
          : s.daysLate > 0
            ? { text: `${s.daysLate} days late`, tone: "bg-madder/15 text-madder" }
            : { text: `Due ${s.dueLabel}`, tone: "bg-saffron/25" };

  return (
    <article className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl">{s.monthLabel}</h3>
          <p className="mt-1 text-sm text-ink/60">
            {s.codOrders} Cash on Delivery {s.codOrders === 1 ? "order" : "orders"} delivered · sales {formatPKR(s.codSales)} ·{" "}
            {rateLabel}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl tabular-nums">{formatPKR(s.commission)}</p>
          <span className={cn("mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold", badge.tone)}>{badge.text}</span>
        </div>
      </div>

      {s.status === "submitted" && s.paidReference && (
        <p className="mt-3 text-sm text-ink/60">Reference you sent: <span className="font-semibold">{s.paidReference}</span>. We&rsquo;ll confirm it soon.</p>
      )}
      {s.status === "open" && s.adminNote && (
        <p className="mt-3 rounded-[0.5rem] bg-madder/8 px-3 py-2 text-sm text-madder">We couldn&rsquo;t find your payment: {s.adminNote}</p>
      )}

      {s.status === "open" &&
        (open ? (
          <form onSubmit={send} className="mt-4 grid gap-3 rounded-[0.5rem] bg-ink/[0.03] p-4 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
            <label className="text-sm font-semibold">
              Paid with
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-paper px-3 font-normal"
              >
                {METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Transaction ID / reference
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value.slice(0, 80))}
                placeholder="e.g. 0123456789"
                className="mt-1.5 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-paper px-3 font-normal outline-none focus:border-ink/70"
              />
            </label>
            <div className="flex gap-2">
              <Button type="submit" disabled={pending || reference.trim().length < 4}>
                {pending ? "Sending…" : "Send"}
              </Button>
              <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
                Back
              </Button>
            </div>
            {message && (
              <div className="sm:col-span-3">
                <FormMessage>{message}</FormMessage>
              </div>
            )}
          </form>
        ) : (
          <div className="mt-4">
            <Button variant="accent" onClick={() => setOpen(true)}>
              I&rsquo;ve paid {formatPKR(s.commission)}
            </Button>
          </div>
        ))}
    </article>
  );
}
