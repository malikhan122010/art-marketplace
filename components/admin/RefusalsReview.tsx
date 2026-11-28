"use client";

import { useState, useTransition } from "react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { resetCodPhone, reviewRefusal } from "@/lib/actions/refusal";
import type { PhoneSummary, Refusal } from "@/lib/data/refusals";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/*
  ADMIN · COD REFUSALS (Stage 12b, D53). Confirm a refusal if the buyer
  really refused; dismiss it if it wasn't their fault. 3 confirmed on one
  number → online payment only, until you reset it.
*/

export function RefusalQueue({ rows }: { rows: Refusal[] }) {
  if (!rows.length) {
    return <p className="rounded-[0.75rem] bg-paper px-5 py-8 text-center text-ink/60 ring-1 ring-ink/8">Nothing to review.</p>;
  }
  return (
    <ul className="grid gap-3">
      {rows.map((r) => (
        <QueueRow key={r.id} r={r} />
      ))}
    </ul>
  );
}

function QueueRow({ r }: { r: Refusal }) {
  const [mode, setMode] = useState<null | "confirm" | "dismiss">(null);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();
  function run() {
    start(async () => {
      const res = await reviewRefusal(r.id, mode === "confirm", note);
      if (res.ok) setMode(null);
      else setMessage(res.message);
    });
  }
  return (
    <li className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold tabular-nums">
            {toLocal(r.phone)} <span className="font-normal text-ink/60">· {r.shipName}, {r.shipCity}</span>
          </p>
          <p className="mt-1 text-sm text-ink/60">
            Order {r.orderNumber} from {r.artistName} · {formatPKR(r.amount)} to collect · {day(r.createdAt)}
          </p>
          {r.artistNote && <p className="mt-2 text-sm">Artist: &ldquo;{r.artistNote}&rdquo;</p>}
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setMode("confirm")} disabled={pending}>Confirm refusal</Button>
          <Button variant="outline" onClick={() => setMode("dismiss")} disabled={pending}>Dismiss</Button>
        </div>
      </div>
      {message && !mode && (
        <div className="mt-3">
          <FormMessage>{message}</FormMessage>
        </div>
      )}
      <ConfirmDialog
        open={!!mode}
        title={mode === "confirm" ? "Confirm this refusal?" : "Dismiss this refusal?"}
        confirmLabel={mode === "confirm" ? "Confirm" : "Dismiss"}
        cancelLabel="Back"
        tone="neutral"
        busy={pending}
        onCancel={() => setMode(null)}
        onConfirm={run}
      >
        <p>
          {mode === "confirm"
            ? "It counts towards this number's limit: after 3 confirmed refusals it can only pay online."
            : "It won't count against the buyer, e.g. if the courier or the artist was at fault."}
        </p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 400))}
          rows={2}
          placeholder={mode === "confirm" ? "Note (optional), e.g. called the buyer, they refused" : "Why? e.g. courier went to the wrong address"}
          className="mt-4 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-ink/70"
        />
        {message && <p className="mt-2 text-sm text-madder">{message}</p>}
      </ConfirmDialog>
    </li>
  );
}

export function PhoneTable({ phones }: { phones: PhoneSummary[] }) {
  if (!phones.length) return <p className="text-ink/60">No numbers with refusals.</p>;
  return (
    <ul className="divide-y divide-ink/10 rounded-[0.75rem] bg-paper ring-1 ring-ink/8">
      {phones.map((p) => (
        <PhoneRow key={p.phone} p={p} />
      ))}
    </ul>
  );
}

function PhoneRow({ p }: { p: PhoneSummary }) {
  const [ask, setAsk] = useState(false);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div>
        <p className="font-semibold tabular-nums">
          {toLocal(p.phone)} <span className="font-normal text-ink/60">· {p.lastName}</span>
        </p>
        <p className="mt-0.5 text-sm text-ink/60">
          {p.confirmed} confirmed of 3{p.reported ? ` · ${p.reported} waiting for review` : ""}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", p.blocked ? "bg-madder/15 text-madder" : "bg-pista/30")}>
          {p.blocked ? "Online payment only" : "Cash on Delivery allowed"}
        </span>
        {p.confirmed > 0 && (
          <Button variant="outline" onClick={() => setAsk(true)} disabled={pending}>
            Reset
          </Button>
        )}
      </div>
      {message && !ask && <p className="w-full text-sm text-madder">{message}</p>}
      <ConfirmDialog
        open={ask}
        title={`Reset ${toLocal(p.phone)}?`}
        confirmLabel="Reset"
        cancelLabel="Back"
        tone="neutral"
        busy={pending}
        onCancel={() => setAsk(false)}
        onConfirm={() =>
          start(async () => {
            const r = await resetCodPhone(p.phone, note);
            if (r.ok) setAsk(false);
            else setMessage(r.message);
          })
        }
      >
        <p>Its confirmed refusals are cleared (kept in the history) and Cash on Delivery works again.</p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 400))}
          rows={2}
          placeholder="Why? e.g. spoke to the buyer, they were travelling"
          className="mt-4 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-ink/70"
        />
        {message && <p className="mt-2 text-sm text-madder">{message}</p>}
      </ConfirmDialog>
    </li>
  );
}

function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}
function day(iso: string) {
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }).format(new Date(iso));
}
