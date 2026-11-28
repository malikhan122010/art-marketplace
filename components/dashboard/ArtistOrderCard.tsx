"use client";

import { useState, useTransition } from "react";
import { Check, Package, PackageCheck, Phone, Truck, Undo2, X } from "lucide-react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { artistOrderAction } from "@/lib/actions/order";
import type { OrderView } from "@/lib/data/orders";
import { formatPKR } from "@/lib/money";
import { OrderItems, StatusBadge, toLocalPhone } from "@/components/shop/OrderBits";

/*
  ONE ORDER in the artist's list (Stage 10c). The next step is always one
  clear button: Confirm → Dispatch (courier + tracking) → Mark delivered.
  Decline (with a reason) is possible before dispatch; a refused Cash on
  Delivery parcel can be reported after dispatch.
*/

const COURIERS = ["TCS", "Leopards", "M&P", "PostEx", "Trax", "Call Courier", "Pakistan Post"];

export function ArtistOrderCard({ order: o, placedLabel }: { order: OrderView; placedLabel: string }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string>();
  const [mode, setMode] = useState<null | "dispatch" | "decline" | "refused" | "deliver">(null);
  const [courier, setCourier] = useState("TCS");
  const [tracking, setTracking] = useState("");
  const [note, setNote] = useState("");
  const [now] = useState(() => Date.now());

  function act(action: "confirm" | "decline" | "dispatch" | "deliver" | "refused") {
    start(async () => {
      const r = await artistOrderAction({ orderId: o.id, action, courier, tracking, note });
      if (r.ok) {
        setMode(null);
        setMessage(undefined);
        setNote("");
      } else setMessage(r.message);
    });
  }

  const cod = o.method === "cod";
  const open = o.status === "placed" || o.status === "confirmed" || o.status === "dispatched";
  const deadline = new Date(new Date(o.placedAt).getTime() + 3 * 86400000);
  const hoursLeft = Math.max(0, Math.round((deadline.getTime() - now) / 3600000));

  return (
    <article className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6" aria-label={`Order ${o.number}`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold tabular-nums">{o.number}</span>
          <StatusBadge status={o.status} />
          <span className="text-sm text-ink/55">{placedLabel}</span>
        </div>
        <span className="text-sm">
          <span className="font-semibold tabular-nums">{formatPKR(o.total)}</span>{" "}
          <span className="text-ink/55">· {cod ? "collect cash on delivery" : "paid online"}</span>
        </span>
      </header>

      <div className="grid gap-6 pt-4 md:grid-cols-[1fr_16rem]">
        <OrderItems items={o.items} size={14} />
        <div className="text-sm">
          <p className="font-semibold">Send to</p>
          <p className="mt-1 leading-relaxed text-ink/75">
            {o.ship.name}
            <br />
            {o.ship.address}
            <br />
            {o.ship.city}
          </p>
          <a href={`tel:${o.ship.phone}`} className="mt-2 inline-flex items-center gap-1.5 font-semibold underline underline-offset-4">
            <Phone size={14} aria-hidden /> {toLocalPhone(o.ship.phone)}
          </a>
          {o.ship.notes && <p className="mt-2 text-ink/60">Note: {o.ship.notes}</p>}
          {o.courier && (
            <p className="mt-3 flex items-center gap-1.5 text-ink/70">
              <Truck size={14} aria-hidden /> {o.courier} · {o.tracking}
            </p>
          )}
          {o.cancelReason && <p className="mt-3 text-ink/60">{o.cancelReason}</p>}
        </div>
      </div>

      {open && (
        <footer className="mt-5 grid gap-3 border-t border-ink/10 pt-4">
          {o.status === "placed" && (
            <p className="text-sm text-ink/60">
              Please confirm within {hoursLeft > 24 ? `${Math.floor(hoursLeft / 24)} day${hoursLeft >= 48 ? "s" : ""}` : `${hoursLeft} hours`}, or the order is cancelled automatically.
            </p>
          )}
          {message && <FormMessage>{message}</FormMessage>}

          {mode === "dispatch" ? (
            <div className="grid gap-3 rounded-[0.5rem] bg-ink/[0.03] p-4 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
              <label className="text-sm font-semibold">
                Courier
                <select
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-paper px-3 font-normal"
                >
                  {COURIERS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Tracking number
                <input
                  value={tracking}
                  onChange={(e) => setTracking(e.target.value.slice(0, 80))}
                  placeholder="From the courier receipt"
                  className="mt-1.5 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-paper px-3 font-normal outline-none focus:border-ink/70"
                />
              </label>
              <div className="flex gap-2">
                <Button onClick={() => act("dispatch")} disabled={pending || !tracking.trim()}>
                  {pending ? "Saving…" : "Mark dispatched"}
                </Button>
                <Button variant="outline" onClick={() => setMode(null)} disabled={pending}>
                  Back
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {o.status === "placed" && (
                <Button onClick={() => act("confirm")} disabled={pending}>
                  <Check size={17} aria-hidden /> {pending ? "Saving…" : "Confirm order"}
                </Button>
              )}
              {o.status === "confirmed" && (
                <Button onClick={() => setMode("dispatch")} disabled={pending}>
                  <Package size={17} aria-hidden /> Dispatch…
                </Button>
              )}
              {o.status === "dispatched" && (
                <Button onClick={() => setMode("deliver")} disabled={pending}>
                  <PackageCheck size={17} aria-hidden /> Mark delivered
                </Button>
              )}
              {(o.status === "placed" || o.status === "confirmed") && (
                <Button variant="outline" onClick={() => setMode("decline")} disabled={pending}>
                  <X size={17} aria-hidden /> Can&rsquo;t fulfil
                </Button>
              )}
              {o.status === "dispatched" && cod && (
                <Button variant="outline" onClick={() => setMode("refused")} disabled={pending}>
                  <Undo2 size={17} aria-hidden /> Parcel refused
                </Button>
              )}
            </div>
          )}
        </footer>
      )}

      <ConfirmDialog
        open={mode === "decline"}
        title="Decline this order?"
        confirmLabel="Decline and refund"
        cancelLabel="Keep the order"
        busy={pending}
        onCancel={() => setMode(null)}
        onConfirm={() => act("decline")}
      >
        <p>The buyer sees your reason{cod ? "" : " and is refunded in full"}. The piece goes back on sale.</p>
        <ReasonInput value={note} onChange={setNote} placeholder="e.g. The piece was damaged while framing" required />
        {message && <p className="mt-2 text-sm text-madder">{message}</p>}
      </ConfirmDialog>

      <ConfirmDialog
        open={mode === "refused"}
        title="Report the parcel as refused?"
        confirmLabel="Report refused"
        cancelLabel="Back"
        busy={pending}
        onCancel={() => setMode(null)}
        onConfirm={() => act("refused")}
      >
        <p>The piece goes back on sale when it returns to you. Our team reviews refused parcels to protect artists from misuse.</p>
        <ReasonInput value={note} onChange={setNote} placeholder="e.g. Buyer wasn't home and refused on the phone" />
      </ConfirmDialog>

      <ConfirmDialog
        open={mode === "deliver"}
        title="Mark as delivered?"
        confirmLabel="Yes, delivered"
        cancelLabel="Not yet"
        tone="neutral"
        busy={pending}
        onCancel={() => setMode(null)}
        onConfirm={() => act("deliver")}
      >
        <p>{cod ? "Only once the courier confirms delivery and the cash was collected." : "Once the courier confirms delivery."}</p>
      </ConfirmDialog>
    </article>
  );
}

function ReasonInput({
  value,
  onChange,
  placeholder,
  required,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  required?: boolean;
}) {
  return (
    <label className="mt-4 block text-sm font-semibold text-ink">
      {required ? "Reason for the buyer" : "Note (optional)"}
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, 300))}
        placeholder={placeholder}
        rows={2}
        className="mt-2 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 font-normal outline-none focus:border-ink/70"
      />
    </label>
  );
}

