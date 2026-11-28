"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Banknote, CreditCard, Lock } from "lucide-react";
import { Field, FormMessage } from "@/components/account/FormBits";
import { TextArea } from "@/components/dashboard/ApplicationForm";
import { CityPicker } from "@/components/dashboard/CityPicker";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { groupBag } from "@/components/shop/BagView";
import { loadBag } from "@/lib/actions/bag";
import { placeOrder, type PlaceResult } from "@/lib/actions/order";
import { clearBag, removeFromBag, useBag } from "@/lib/bag";
import type { BagLine } from "@/lib/data/artworks";
import { formatPKR } from "@/lib/money";
import { normalisePkPhone } from "@/lib/validation/auth";
import { PhoneVerified, PhoneVerify } from "@/components/shop/PhoneVerify";
import { cn } from "@/lib/cn";

/*
  CHECKOUT FORM (Stage 10b). Delivery details + how to pay. One payment
  method covers the whole checkout: Cash on Delivery is offered only when
  every parcel qualifies (D43), otherwise it's online. The database checks
  prices, stock and the COD rules again when the order is placed.
*/

export interface CheckoutSavedAddress {
  id: string;
  label: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  isDefault: boolean;
}

export function CheckoutForm({
  initial,
  saved = [],
  initialSavedId = null,
  verifiedPhones = [],
  blockedPhones = [],
}: {
  initial: { name: string; phone: string; city: string; address: string };
  saved?: CheckoutSavedAddress[];
  initialSavedId?: string | null;
  verifiedPhones?: string[];
  blockedPhones?: string[];
}) {
  const router = useRouter();
  const bag = useBag();
  const key = bag.map((e) => e.slug).join(",");
  const [data, setData] = useState<{ key: string; lines: BagLine[]; codMax: number } | null>(null);
  const [form, setForm] = useState({ ...initial, notes: "" });
  const [method, setMethod] = useState<"cod" | "online" | null>(null);
  const [result, setResult] = useState<PlaceResult>({});
  const [pending, start] = useTransition();
  const [placed, setPlaced] = useState(false);
  const [verified, setVerified] = useState<string[]>(verifiedPhones);
  const [pick, setPick] = useState<string>(initialSavedId ?? "new");
  const [saveIt, setSaveIt] = useState(saved.length === 0);
  const [label, setLabel] = useState(saved.length === 0 ? "Home" : "");

  function choose(id: string) {
    setPick(id);
    const a = saved.find((x) => x.id === id);
    if (a) setForm((f) => ({ ...f, name: a.name, phone: a.phone, city: a.city, address: a.address }));
    else setForm((f) => ({ ...f, city: "", address: "" }));
  }

  useEffect(() => {
    if (!key) return;
    let alive = true;
    loadBag(key.split(","))
      .then((r) => {
        if (!alive) return;
        key.split(",").filter((s) => !r.lines.some((l) => l.slug === s)).forEach(removeFromBag);
        setData({ key, lines: r.lines, codMax: r.codMaxPKR });
      })
      .catch(() => alive && setData({ key, lines: [], codMax: 0 }));
    return () => {
      alive = false;
    };
  }, [key]);

  const qtys = useMemo(() => Object.fromEntries(bag.map((e) => [e.slug, e.qty])), [bag]);
  const lines = data ? data.lines.filter((l) => qtys[l.slug]) : [];
  const groups = groupBag(lines, qtys, data?.codMax ?? 0);
  const itemsTotal = groups.reduce((n, g) => n + g.subtotal, 0);
  const shippingTotal = groups.reduce((n, g) => n + g.shipping, 0);
  const typedN = normalisePkPhone(form.phone);
  const phoneBlocked = !!typedN && blockedPhones.includes(typedN);
  const codOk = groups.length > 0 && groups.every((g) => g.cod.ok) && !phoneBlocked;
  const codWhy = phoneBlocked
    ? "Not available for this number after several refused parcels. Please pay online."
    : groups.find((g) => !g.cod.ok)?.cod.reason;
  const chosen = method === "cod" && !codOk ? "online" : (method ?? (codOk ? null : "online"));
  const phoneN = normalisePkPhone(form.phone);
  const needPhone = chosen === "cod" && (!phoneN || !verified.includes(phoneN));

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!chosen) {
      setResult({ errors: { method: "Please choose how to pay." }, message: "Please check the highlighted parts." });
      return;
    }
    if (needPhone) {
      setResult({ message: "Please confirm your mobile number with the code first." });
      return;
    }
    const items = groups.flatMap((g) => g.lines.map((l) => ({ slug: l.slug, qty: l.qty })));
    start(async () => {
      const r = await placeOrder({
        ship_name: form.name,
        ship_phone: form.phone,
        ship_city: form.city,
        ship_address: form.address,
        ship_notes: form.notes,
        method: chosen,
        save_address: pick === "new" && saveIt,
        address_label: label.trim() || "Home",
        items,
      });
      setResult(r);
      if (r.ok && r.checkoutId) {
        setPlaced(true);
        clearBag(items.map((i) => i.slug));
        router.push(`/checkout/${r.checkoutId}`);
      }
    });
  }

  if (placed) return <p className="text-ink/60">Opening your order…</p>;
  if (!key) {
    return (
      <div className="rounded-[0.75rem] bg-paper p-10 text-center ring-1 ring-ink/8">
        <p className="font-display text-3xl">Your bag is empty</p>
        <div className="mt-8">
          <Button href="/explore" variant="accent">Explore the gallery</Button>
        </div>
      </div>
    );
  }
  if (!data || (data.key !== key && lines.length === 0)) return <p className="text-ink/60">Loading your bag…</p>;

  const err = result.errors ?? {};

  return (
    <form onSubmit={submit} noValidate className="grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="grid gap-6">
        <section className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8" aria-labelledby="ship-h">
          <h2 id="ship-h" className="font-display text-2xl">Delivery details</h2>
          <p className="mt-1 text-sm text-ink/60">Where each artist should send their parcel.</p>
          {saved.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2" role="radiogroup" aria-label="Saved addresses">
              {[...saved.map((a) => ({ id: a.id, text: a.label, sub: a.city })), { id: "new", text: "New address", sub: "" }].map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={pick === o.id}
                  onClick={() => choose(o.id)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm transition-colors",
                    pick === o.id ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink/50",
                  )}
                >
                  <span className="font-semibold">{o.text}</span>
                  {o.sub && <span className={pick === o.id ? "text-paper/70" : "text-ink/50"}> · {o.sub}</span>}
                </button>
              ))}
            </div>
          )}
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Full name" value={form.name} onChange={(e) => set("name")(e.target.value)} error={err.ship_name} autoComplete="name" maxLength={80} />
            <Field label="Mobile number" value={form.phone} onChange={(e) => set("phone")(e.target.value)} error={err.ship_phone} hint="e.g. 0300 1234567 — the courier will call this" inputMode="tel" autoComplete="tel" maxLength={16} />
            <div className="sm:col-span-2">
              <CityPicker label="City" value={form.city} onChange={set("city")} error={err.ship_city} />
            </div>
            <div className="sm:col-span-2">
              <TextArea label="Full address" value={form.address} onChange={set("address")} error={err.ship_address} hint="e.g. House 12, Street 4, Gulberg III, near Main Market" rows={3} max={300} />
            </div>
            {pick === "new" && (
              <div className="grid gap-3 sm:col-span-2 sm:grid-cols-[auto_1fr] sm:items-center">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={saveIt} onChange={(e) => setSaveIt(e.target.checked)} className="size-4 accent-ink" />
                  Save this address for next time
                </label>
                {saveIt && (
                  <input
                    value={label}
                    onChange={(e) => setLabel(e.target.value.slice(0, 30))}
                    placeholder="Name it, e.g. Home or Office"
                    aria-label="Name for this address"
                    className="h-10 w-full max-w-xs rounded-[0.5rem] border border-ink/20 bg-transparent px-3 text-sm outline-none focus:border-ink/70"
                  />
                )}
              </div>
            )}
            <div className="sm:col-span-2">
              <TextArea label="Notes for the artist (optional)" value={form.notes} onChange={set("notes")} error={err.ship_notes} hint="e.g. Please call before coming, gate is on the side street" rows={2} max={300} />
            </div>
          </div>
        </section>

        <section className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8" aria-labelledby="pay-h">
          <h2 id="pay-h" className="font-display text-2xl">How would you like to pay?</h2>
          <div className="mt-5 grid gap-3" role="radiogroup" aria-labelledby="pay-h">
            <PayOption
              icon={<Banknote size={20} aria-hidden />}
              title="Cash on Delivery"
              text={codOk ? "Pay the courier in cash when each parcel arrives." : codWhy ?? "Not available for this order."}
              selected={chosen === "cod"}
              disabled={!codOk}
              onSelect={() => setMethod("cod")}
            />
            <PayOption
              icon={<CreditCard size={20} aria-hidden />}
              title="Pay online"
              text="Card, bank or wallet. While we're testing, this is a pretend payment — no real money moves."
              selected={chosen === "online"}
              onSelect={() => setMethod("online")}
            />
          </div>
          {err.method && <p className="mt-2 text-sm text-madder">{err.method}</p>}
          {chosen === "cod" && phoneN && (
            <div className="mt-4">
              {verified.includes(phoneN) ? (
                <PhoneVerified phone={phoneN} />
              ) : (
                <PhoneVerify phone={form.phone} onVerified={(p) => setVerified((v) => [...v, p])} />
              )}
            </div>
          )}
        </section>
      </div>

      <aside className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 lg:sticky lg:top-24" aria-label="Your order">
        <h2 className="font-display text-2xl">Your order</h2>
        <div className="mt-4 grid gap-5">
          {groups.map((g) => (
            <div key={g.artist.slug} className="border-b border-ink/10 pb-4">
              <p className="text-sm text-ink/55">
                From <span className="font-semibold text-ink">{g.artist.name}</span>
              </p>
              <ul className="mt-3 grid gap-3">
                {g.lines.map((l) => (
                  <li key={l.slug} className="flex items-center gap-3">
                    <span className={cn("relative size-14 shrink-0 rounded-[0.25rem] p-1.5", l.mat === "charcoal" ? "bg-mat-charcoal" : l.mat === "stone" ? "bg-mat-stone" : "bg-mat-ivory")}>
                      <span className="relative block size-full">
                        <Image src={l.image.src} alt="" fill sizes="56px" className="object-contain" />
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block truncate font-display italic">{l.title}</span>
                      {l.qty > 1 && <span className="text-ink/55">× {l.qty}</span>}
                    </span>
                    <span className="text-sm tabular-nums">{formatPKR(l.pricePKR * l.qty)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex justify-between text-sm text-ink/60">
                <span>Shipping</span>
                <span className="tabular-nums">{g.shipping ? formatPKR(g.shipping) : "Free"}</span>
              </p>
            </div>
          ))}
        </div>
        <dl className="mt-4 grid gap-2 text-[0.9375rem]">
          <div className="flex justify-between"><dt className="text-ink/60">Pieces</dt><dd className="tabular-nums">{formatPKR(itemsTotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-ink/60">Shipping</dt><dd className="tabular-nums">{shippingTotal ? formatPKR(shippingTotal) : "Free"}</dd></div>
          <div className="mt-2 flex justify-between border-t border-ink/10 pt-3 font-display text-2xl">
            <dt>Total</dt><dd className="tabular-nums">{formatPKR(itemsTotal + shippingTotal)}</dd>
          </div>
        </dl>
        {result.message && !result.ok && (
          <div className="mt-4"><FormMessage>{result.message}</FormMessage></div>
        )}
        <Button type="submit" size="lg" variant="accent" className="mt-6 w-full" disabled={pending || groups.length === 0 || needPhone} aria-busy={pending}>
          {pending ? "Placing your order…" : chosen === "online" ? "Continue to payment" : "Place order"}
        </Button>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-ink/55">
          <Lock size={12} aria-hidden /> You can cancel any time before it&rsquo;s dispatched.
        </p>
        <p className="mt-2 text-center text-xs leading-relaxed text-ink/50">
          By placing your order you agree to our{" "}
          <TransitionLink href="/terms" className="underline underline-offset-2">Terms</TransitionLink> and{" "}
          <TransitionLink href="/help/returns" className="underline underline-offset-2">Returns policy</TransitionLink>.
        </p>
        <p className="mt-2 text-center text-xs">
          <TransitionLink href="/bag" className="font-semibold text-ink/60 underline underline-offset-4 hover:text-ink">Back to your bag</TransitionLink>
        </p>
      </aside>
    </form>
  );
}

function PayOption({
  icon,
  title,
  text,
  selected,
  disabled,
  onSelect,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex w-full items-start gap-4 rounded-[0.625rem] border p-4 text-left transition-colors",
        selected ? "border-ink bg-ink/[0.03]" : "border-ink/15 hover:border-ink/40",
        disabled && "cursor-not-allowed opacity-55 hover:border-ink/15",
      )}
    >
      <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2", selected ? "border-ink" : "border-ink/30")}>
        {selected && <span className="size-2.5 rounded-full bg-ink" />}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-semibold">{icon}{title}</span>
        <span className="mt-1 block text-sm text-ink/60">{text}</span>
      </span>
    </button>
  );
}
