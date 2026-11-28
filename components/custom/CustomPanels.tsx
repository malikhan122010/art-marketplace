"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, FlaskConical, Hammer, PackageCheck, X } from "lucide-react";
import { Field, FormMessage } from "@/components/account/FormBits";
import { TextArea } from "@/components/dashboard/ApplicationForm";
import { CityPicker } from "@/components/dashboard/CityPicker";
import { PhotoPicker } from "@/components/custom/PhotoPicker";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  cancelCustom,
  declineCustom,
  payCustomDeposit,
  placeCustomOrder,
  progressCustom,
  quoteCustom,
  type CustomResult,
} from "@/lib/actions/custom";
import type { CustomDetail } from "@/lib/data/custom";
import { formatPKR } from "@/lib/money";
import { normalisePkPhone } from "@/lib/validation/auth";
import { PhoneVerified, PhoneVerify } from "@/components/shop/PhoneVerify";
import { cn } from "@/lib/cn";

/*
  WHAT CAN I DO NEXT? (Stage 11c) One panel for the buyer and one for the
  artist, showing only the step that's possible right now.
*/

const box = "rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6";

/* ============================== BUYER ============================== */

export function BuyerCustomPanel({
  r,
  cod,
  initialShip,
  verifiedPhones = [],
}: {
  r: CustomDetail;
  cod: { ok: boolean; reason?: string };
  initialShip: { name: string; phone: string; city: string; address: string };
  verifiedPhones?: string[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string>();
  const [ask, setAsk] = useState(false);
  const q = r.quote;
  const balance = q ? q.price - (r.depositStatus === "paid" ? q.deposit : 0) : 0;

  function run(fn: () => Promise<CustomResult>) {
    start(async () => {
      const res = await fn();
      setAsk(false);
      if (!res.ok) setMessage(res.message);
    });
  }

  const cancelText =
    r.status === "in_progress" || r.status === "ready"
      ? `The artist has already started, so the deposit (${formatPKR(q?.deposit ?? 0)}) is kept for their time.`
      : r.status === "accepted"
        ? `Work hasn't started yet, so your deposit (${formatPKR(q?.deposit ?? 0)}) is refunded in full.`
        : "Nothing has been paid, so there's nothing to refund.";

  return (
    <div className="grid gap-4">
      {r.status === "requested" && (
        <div className={box}>
          <p className="font-semibold">Waiting for {r.artist.name}&rsquo;s quote</p>
          <p className="mt-1 text-sm text-ink/65">They&rsquo;ll reply with a price, a deposit and how long it takes. You can message them below.</p>
        </div>
      )}

      {r.status === "quoted" && q && (
        <div className={box}>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-saffron/20 px-3 py-1 text-xs font-semibold">
            <FlaskConical size={13} aria-hidden /> Test payment, no real money moves
          </p>
          <h2 className="mt-4 flex items-center gap-2 font-display text-2xl">
            <CreditCard size={22} aria-hidden /> Accept and pay the {q.depositPct}% deposit
          </h2>
          <p className="mt-2 text-sm text-ink/65">
            {formatPKR(q.deposit)} now · {formatPKR(q.price - q.deposit)}
            {q.shipping ? ` + ${formatPKR(q.shipping)} shipping` : ""} when the piece is ready (online or cash on delivery).
            If you cancel before the artist starts, the deposit is refunded in full; after that it&rsquo;s kept.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button variant="accent" size="lg" disabled={pending} onClick={() => run(() => payCustomDeposit(r.id, true))}>
              {pending ? "Processing…" : `Pay ${formatPKR(q.deposit)} (test)`}
            </Button>
            <Button variant="outline" size="lg" disabled={pending} onClick={() => run(() => payCustomDeposit(r.id, false))}>
              Simulate a failed payment
            </Button>
          </div>
        </div>
      )}

      {r.status === "accepted" && (
        <div className={box}>
          <p className="font-semibold">Deposit paid. Waiting for {r.artist.name} to start.</p>
          <p className="mt-1 text-sm text-ink/65">Until they start, you can cancel and get the full deposit back.</p>
        </div>
      )}

      {r.status === "in_progress" && (
        <div className={box}>
          <p className="font-semibold">{r.artist.name} is working on your piece</p>
          <p className="mt-1 text-sm text-ink/65">Progress photos and messages appear below. You&rsquo;ll pay the rest when it&rsquo;s finished.</p>
        </div>
      )}

      {r.status === "ready" && q && <PayRest r={r} balance={balance} cod={cod} initialShip={initialShip} verifiedPhones={verifiedPhones} onDone={(id) => router.push(`/checkout/${id}`)} />}

      {r.status === "ordered" && r.orderId && (
        <div className={box}>
          <p className="font-semibold">Your piece is on its way through the usual order steps.</p>
          <TransitionLink href={`/account/orders/${r.orderId}`} className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">
            Follow the order
          </TransitionLink>
        </div>
      )}

      {r.status === "completed" && (
        <div className={cn(box, "bg-pista/15")}>
          <p className="font-semibold">Delivered. We hope you love it!</p>
          {r.orderId && (
            <TransitionLink href={`/account/orders/${r.orderId}`} className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">
              See the order
            </TransitionLink>
          )}
        </div>
      )}

      {(r.status === "declined" || r.status === "cancelled") && (
        <div className={box}>
          <p className="font-semibold">{r.status === "declined" ? `${r.artist.name} declined this request` : "This request was cancelled"}</p>
          {r.closeReason && <p className="mt-1 text-sm text-ink/65">{r.closeReason}</p>}
          {r.depositStatus === "refunded" && <p className="mt-1 text-sm text-ink/65">Your deposit was refunded in full.</p>}
          {r.depositStatus === "kept" && <p className="mt-1 text-sm text-ink/65">The deposit was kept (the work had started).</p>}
        </div>
      )}

      {message && <FormMessage>{message}</FormMessage>}

      {["requested", "quoted", "accepted", "in_progress", "ready"].includes(r.status) && (
        <div>
          <button type="button" onClick={() => setAsk(true)} className="inline-flex items-center gap-1 text-sm font-semibold text-ink/60 hover:text-madder">
            <X size={15} aria-hidden /> {r.status === "quoted" ? "No thanks, cancel the request" : "Cancel this request"}
          </button>
        </div>
      )}
      <ConfirmDialog
        open={ask}
        title="Cancel this request?"
        confirmLabel="Yes, cancel"
        cancelLabel="Keep it"
        busy={pending}
        onCancel={() => setAsk(false)}
        onConfirm={() => run(() => cancelCustom(r.id, ""))}
      >
        <p>{cancelText}</p>
      </ConfirmDialog>
    </div>
  );
}

function PayRest({
  r,
  balance,
  cod,
  initialShip,
  verifiedPhones,
  onDone,
}: {
  r: CustomDetail;
  balance: number;
  cod: { ok: boolean; reason?: string };
  initialShip: { name: string; phone: string; city: string; address: string };
  verifiedPhones: string[];
  onDone: (checkoutId: string) => void;
}) {
  const [verified, setVerified] = useState<string[]>(verifiedPhones);
  const [ship, setShip] = useState({ ...initialShip, notes: "" });
  const [method, setMethod] = useState<"cod" | "online">(cod.ok ? "cod" : "online");
  const [result, setResult] = useState<CustomResult>({});
  const [pending, start] = useTransition();
  const shipping = r.quote?.shipping ?? 0;
  const err = result.errors ?? {};
  const set = (k: keyof typeof ship) => (v: string) => setShip((s) => ({ ...s, [k]: v }));
  const phoneN = normalisePkPhone(ship.phone);
  const needPhone = method === "cod" && (!phoneN || !verified.includes(phoneN));

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (needPhone) return setResult({ message: "Please confirm your mobile number with the code first." });
    start(async () => {
      const res = await placeCustomOrder({
        requestId: r.id,
        method,
        ship_name: ship.name,
        ship_phone: ship.phone,
        ship_city: ship.city,
        ship_address: ship.address,
        ship_notes: ship.notes,
      });
      setResult(res);
      if (res.ok && res.id) onDone(res.id);
    });
  }

  return (
    <form onSubmit={send} noValidate className={box}>
      <h2 className="flex items-center gap-2 font-display text-2xl">
        <PackageCheck size={22} aria-hidden /> Your piece is ready
      </h2>
      <p className="mt-2 text-sm text-ink/65">
        Still to pay: <span className="font-semibold text-ink">{formatPKR(balance + shipping)}</span> ({formatPKR(balance)}
        {shipping ? ` + ${formatPKR(shipping)} shipping` : ", free shipping"}). The deposit is already paid.
      </p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Field label="Full name" value={ship.name} onChange={(e) => set("name")(e.target.value)} error={err.ship_name} autoComplete="name" maxLength={80} />
        <Field label="Mobile number" value={ship.phone} onChange={(e) => set("phone")(e.target.value)} error={err.ship_phone} hint="e.g. 0300 1234567" inputMode="tel" maxLength={16} />
        <div className="sm:col-span-2">
          <CityPicker label="City" value={ship.city} onChange={set("city")} error={err.ship_city} />
        </div>
        <div className="sm:col-span-2">
          <TextArea label="Full address" value={ship.address} onChange={set("address")} error={err.ship_address} hint="e.g. House 12, Street 4, Gulberg III" rows={2} max={300} />
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="How to pay the rest">
        {(
          [
            { v: "cod", t: "Cash on Delivery", d: cod.ok ? "Pay the courier when it arrives." : (cod.reason ?? "Not available.") },
            { v: "online", t: "Pay online", d: "Test payment for now." },
          ] as const
        ).map((o) => (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={method === o.v}
            disabled={o.v === "cod" && !cod.ok}
            onClick={() => setMethod(o.v)}
            className={cn(
              "rounded-[0.625rem] border p-4 text-left",
              method === o.v ? "border-ink bg-ink/[0.03]" : "border-ink/15",
              o.v === "cod" && !cod.ok && "cursor-not-allowed opacity-55",
            )}
          >
            <span className="font-semibold">{o.t}</span>
            <span className="mt-1 block text-sm text-ink/60">{o.d}</span>
          </button>
        ))}
      </div>
      {method === "cod" && phoneN && (
        <div className="mt-4">
          {verified.includes(phoneN) ? (
            <PhoneVerified phone={phoneN} />
          ) : (
            <PhoneVerify phone={ship.phone} onVerified={(p) => setVerified((v) => [...v, p])} />
          )}
        </div>
      )}
      {result.message && !result.ok && (
        <div className="mt-4">
          <FormMessage>{result.message}</FormMessage>
        </div>
      )}
      <div className="mt-5">
        <Button type="submit" size="lg" variant="accent" disabled={pending || needPhone}>
          {pending ? "Placing…" : method === "online" ? "Continue to payment" : "Place order"}
        </Button>
      </div>
    </form>
  );
}

/* ============================== ARTIST ============================== */

export function ArtistCustomPanel({ r, buyerName }: { r: CustomDetail; buyerName: string }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string>();
  const [mode, setMode] = useState<null | "decline" | "cancel">(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<{ path: string; preview: string }[]>([]);

  function run(fn: () => Promise<CustomResult>) {
    start(async () => {
      const res = await fn();
      if (res.ok) {
        setMode(null);
        setMessage(undefined);
        setNote("");
        setPhoto([]);
      } else setMessage(res.message);
    });
  }

  return (
    <div className="grid gap-4">
      {(r.status === "requested" || r.status === "quoted") && <QuoteForm r={r} />}

      {r.status === "accepted" && (
        <div className={box}>
          <p className="font-semibold">Deposit paid. Start when you&rsquo;re ready.</p>
          <p className="mt-1 text-sm text-ink/65">
            Once you start, the buyer can no longer get the deposit back if they cancel.
          </p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 1000))}
            rows={2}
            placeholder="A note for the buyer (optional), e.g. sketching the layout today"
            className="mt-4 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-ink/70"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <PhotoPicker max={1} value={photo} onChange={setPhoto} onError={setMessage} label="Photo (optional)" />
            <Button disabled={pending} onClick={() => run(() => progressCustom(r.id, "start", note, photo[0]?.path ?? ""))}>
              <Hammer size={16} aria-hidden /> {pending ? "Saving…" : "Start work"}
            </Button>
          </div>
        </div>
      )}

      {r.status === "in_progress" && (
        <div className={box}>
          <p className="font-semibold">Finished? Show {buyerName} the piece.</p>
          <p className="mt-1 text-sm text-ink/65">Add a clear photo of the finished work. The buyer then pays the rest and you dispatch it from Orders.</p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 1000))}
            rows={2}
            placeholder="A note (optional), e.g. varnished and ready to pack"
            className="mt-4 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-ink/70"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <PhotoPicker max={1} value={photo} onChange={setPhoto} onError={setMessage} label="Photo of the finished piece" />
            <Button disabled={pending || !photo.length} onClick={() => run(() => progressCustom(r.id, "ready", note, photo[0]?.path ?? ""))}>
              <PackageCheck size={16} aria-hidden /> {pending ? "Saving…" : "Mark ready"}
            </Button>
          </div>
          <p className="mt-3 text-sm text-ink/60">Use the conversation below for progress photos along the way.</p>
        </div>
      )}

      {r.status === "ready" && (
        <div className={box}>
          <p className="font-semibold">Waiting for {buyerName} to pay the rest</p>
          <p className="mt-1 text-sm text-ink/65">The order appears in your Orders as soon as they do.</p>
        </div>
      )}

      {(r.status === "ordered" || r.status === "completed") && (
        <div className={box}>
          <p className="font-semibold">{r.status === "completed" ? "Delivered. Well done!" : "Now a normal order: confirm and dispatch it from Orders."}</p>
          <TransitionLink href="/dashboard/orders" className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">
            Open Orders
          </TransitionLink>
        </div>
      )}

      {(r.status === "declined" || r.status === "cancelled") && (
        <div className={box}>
          <p className="font-semibold">{r.status === "declined" ? "You declined this request" : "This request was cancelled"}</p>
          {r.closeReason && <p className="mt-1 text-sm text-ink/65">{r.closeReason}</p>}
          {r.depositStatus === "kept" && <p className="mt-1 text-sm text-ink/65">The deposit is yours (work had started).</p>}
          {r.depositStatus === "refunded" && <p className="mt-1 text-sm text-ink/65">The buyer&rsquo;s deposit was refunded.</p>}
        </div>
      )}

      {message && !mode && <FormMessage>{message}</FormMessage>}

      {(r.status === "requested" || r.status === "quoted") && (
        <button type="button" onClick={() => setMode("decline")} className="justify-self-start text-sm font-semibold text-ink/60 hover:text-madder">
          Decline this request
        </button>
      )}
      {["accepted", "in_progress", "ready"].includes(r.status) && (
        <button type="button" onClick={() => setMode("cancel")} className="justify-self-start text-sm font-semibold text-ink/60 hover:text-madder">
          I can&rsquo;t finish this
        </button>
      )}

      <ConfirmDialog
        open={!!mode}
        title={mode === "decline" ? "Decline this request?" : "Stop this custom piece?"}
        confirmLabel={mode === "decline" ? "Decline" : "Stop and refund"}
        cancelLabel="Back"
        busy={pending}
        onCancel={() => setMode(null)}
        onConfirm={() => run(() => (mode === "decline" ? declineCustom(r.id, reason) : cancelCustom(r.id, reason)))}
      >
        <p>{mode === "decline" ? "The buyer sees your reason." : "The buyer sees your reason and gets the deposit back in full."}</p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value.slice(0, 400))}
          rows={2}
          placeholder={mode === "decline" ? "e.g. I'm fully booked until March" : "e.g. I'm unwell and can't finish in time"}
          className="mt-4 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-ink/70"
        />
        {message && <p className="mt-2 text-sm text-madder">{message}</p>}
      </ConfirmDialog>
    </div>
  );
}

function QuoteForm({ r }: { r: CustomDetail }) {
  const [q, setQ] = useState({
    price: String(r.quote?.price ?? ""),
    depositPct: r.quote?.depositPct ?? 50,
    shipping: String(r.quote?.shipping ?? ""),
    days: String(r.quote?.days ?? ""),
    note: r.quote?.note ?? "",
  });
  const [result, setResult] = useState<CustomResult>({});
  const [pending, start] = useTransition();
  const err = result.errors ?? {};
  const price = Number(q.price) || 0;
  const deposit = Math.round((price * q.depositPct) / 100);

  function send(e: React.FormEvent) {
    e.preventDefault();
    start(async () => setResult(await quoteCustom({ requestId: r.id, ...q, shipping: q.shipping || 0 })));
  }

  return (
    <form onSubmit={send} noValidate className={box}>
      <h2 className="font-display text-2xl">{r.status === "quoted" ? "Update your quote" : "Send a quote"}</h2>
      {r.status === "quoted" && <p className="mt-1 text-sm text-ink/60">The buyer hasn&rsquo;t accepted yet, so you can still change it.</p>}
      <div className="mt-5 grid gap-5 sm:grid-cols-3">
        <Field label="Price (Rs)" inputMode="numeric" value={q.price} onChange={(e) => setQ({ ...q, price: e.target.value.replace(/[^\d]/g, "") })} error={err.price} maxLength={8} />
        <Field label="Shipping (Rs)" inputMode="numeric" value={q.shipping} onChange={(e) => setQ({ ...q, shipping: e.target.value.replace(/[^\d]/g, "") })} error={err.shipping} hint="0 for free" maxLength={6} />
        <Field label="Days to finish" inputMode="numeric" value={q.days} onChange={(e) => setQ({ ...q, days: e.target.value.replace(/[^\d]/g, "") })} error={err.days} maxLength={3} />
      </div>
      <label className="mt-5 block">
        <span className="text-sm font-semibold">Deposit: {q.depositPct}%{price ? ` = ${formatPKR(deposit)}` : ""}</span>
        <input
          type="range"
          min={30}
          max={50}
          step={5}
          value={q.depositPct}
          onChange={(e) => setQ({ ...q, depositPct: Number(e.target.value) })}
          className="mt-2 block w-full max-w-sm accent-ink"
        />
        <span className="mt-1 block text-sm text-ink/60">Paid up front. Kept if the buyer cancels after you start.</span>
      </label>
      <div className="mt-5">
        <TextArea label="Note for the buyer (optional)" value={q.note} onChange={(v) => setQ({ ...q, note: v })} hint="What's included, materials, framing…" rows={3} max={1000} />
      </div>
      {(result.message || result.ok) && (
        <div className="mt-4">
          <FormMessage ok={result.ok}>{result.ok ? "Quote sent." : result.message}</FormMessage>
        </div>
      )}
      <div className="mt-5">
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : r.status === "quoted" ? "Update quote" : "Send quote"}
        </Button>
      </div>
    </form>
  );
}
