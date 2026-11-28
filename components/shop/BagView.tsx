"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Minus, Plus, Truck, X } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { loadBag } from "@/lib/actions/bag";
import { removeFromBag, setBagQty, useBag } from "@/lib/bag";
import type { BagLine } from "@/lib/data/artworks";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/*
  THE BAG PAGE (Stage 10a). Pieces are grouped by artist because each artist
  ships their own parcel: shipping is charged once per artist, the highest
  fee among their pieces (D42). Cash on Delivery is shown per artist: it
  needs every piece to allow COD and that artist's part to be within the
  limit (D43). Prices and stock are always read fresh from the gallery.
*/

const matBg = (m: string) =>
  m === "charcoal"
    ? "bg-mat-charcoal"
    : m === "stone"
      ? "bg-mat-stone"
      : "bg-mat-ivory";

export interface BagGroup {
  artist: BagLine["artist"];
  lines: (BagLine & { qty: number })[];
  subtotal: number;
  shipping: number;
  total: number;
  cod: { ok: boolean; reason?: string };
}

export function groupBag(
  lines: BagLine[],
  qtys: Record<string, number>,
  codMax: number,
): BagGroup[] {
  const groups = new Map<string, BagGroup>();
  for (const l of lines) {
    const qty = Math.max(1, Math.min(l.stock, qtys[l.slug] ?? 1));
    const g = groups.get(l.artist.slug) ?? {
      artist: l.artist,
      lines: [],
      subtotal: 0,
      shipping: 0,
      total: 0,
      cod: { ok: true },
    };
    g.lines.push({ ...l, qty });
    g.subtotal += l.pricePKR * qty;
    g.shipping = Math.max(g.shipping, l.shippingFeePKR);
    groups.set(l.artist.slug, g);
  }
  return [...groups.values()].map((g) => {
    const total = g.subtotal + g.shipping;
    const noCod = g.lines.find((l) => !l.codAvailable);
    const cod = noCod
      ? { ok: false, reason: `“${noCod.title}” is online payment only.` }
      : total > codMax
        ? {
            ok: false,
            reason: `Over the ${formatPKR(codMax)} Cash on Delivery limit, so this part is paid online.`,
          }
        : { ok: true };
    return { ...g, total, cod };
  });
}

export function BagView() {
  const bag = useBag();
  const slugs = useMemo(() => bag.map((e) => e.slug), [bag]);
  const key = slugs.join(",");
  const [data, setData] = useState<{
    key: string;
    lines: BagLine[];
    codMax: number;
  } | null>(null);
  const [gone, setGone] = useState<number>(0);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    loadBag(key.split(","))
      .then((r) => {
        if (!alive) return;
        // pieces that are no longer on sale leave the bag
        const missing = key
          .split(",")
          .filter((s) => !r.lines.some((l) => l.slug === s));
        if (missing.length) {
          missing.forEach(removeFromBag);
          setGone((n) => n + missing.length);
        }
        setData({ key, lines: r.lines, codMax: r.codMaxPKR });
      })
      .catch(() => alive && setData({ key, lines: [], codMax: 0 }));
    return () => {
      alive = false;
    };
  }, [key]);

  const qtys = useMemo(
    () => Object.fromEntries(bag.map((e) => [e.slug, e.qty])),
    [bag],
  );
  const ready =
    !key ||
    data?.key === key ||
    (data && data.lines.every((l) => slugs.includes(l.slug)));
  const lines = data ? data.lines.filter((l) => slugs.includes(l.slug)) : [];
  const groups = groupBag(lines, qtys, data?.codMax ?? 0);
  const itemsTotal = groups.reduce((n, g) => n + g.subtotal, 0);
  const shippingTotal = groups.reduce((n, g) => n + g.shipping, 0);
  const count = groups.reduce(
    (n, g) => n + g.lines.reduce((m, l) => m + l.qty, 0),
    0,
  );

  if (!key) {
    return (
      <div className="rounded-[0.75rem] bg-paper p-10 text-center ring-1 ring-ink/8">
        <p className="font-display text-3xl">Your bag is empty</p>
        <p className="mt-3 text-ink/65">
          When you find a piece you love, add it here.
        </p>
        {gone > 0 && (
          <p className="mt-3 text-sm text-ink/55">
            Some pieces were removed because they&rsquo;re no longer available.
          </p>
        )}
        <div className="mt-8">
          <Button href="/explore" variant="accent">
            Explore the gallery
          </Button>
        </div>
      </div>
    );
  }
  if (!ready || !data) return <p className="text-ink/60">Loading your bag…</p>;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="grid gap-6">
        {gone > 0 && (
          <p
            role="status"
            className="rounded-[0.5rem] bg-saffron/15 px-4 py-3 text-sm ring-1 ring-saffron/40"
          >
            {gone === 1 ? "One piece was" : `${gone} pieces were`} removed
            because they&rsquo;re no longer available.
          </p>
        )}
        {groups.map((g) => (
          <section
            key={g.artist.slug}
            className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6"
            aria-label={`From ${g.artist.name}`}
          >
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink/10 pb-4">
              <p>
                <span className="text-sm text-ink/55">From </span>
                <TransitionLink
                  href={`/artists/${g.artist.slug}`}
                  className="font-display text-xl hover:underline"
                >
                  {g.artist.name}
                </TransitionLink>
              </p>
              <p className="flex items-center gap-1.5 text-sm text-ink/55">
                <Truck size={15} aria-hidden /> One parcel from {g.artist.city}
              </p>
            </header>

            <ul className="divide-y divide-ink/8">
              {g.lines.map((l) => {
                const canChange = l.kind !== "original" && l.stock > 1;
                return (
                  <li key={l.slug} className="flex gap-4 py-4">
                    <TransitionLink
                      href={`/artwork/${l.slug}`}
                      transition={{ label: l.title, variant: "artwork" }}
                      className={cn(
                        "relative block size-24 shrink-0 rounded-[0.375rem] p-2 sm:size-28",
                        matBg(l.mat),
                      )}
                      aria-label={l.title}
                    >
                      <span className="relative block size-full">
                        <Image
                          src={l.image.src}
                          alt=""
                          fill
                          sizes="112px"
                          className="object-contain"
                        />
                      </span>
                    </TransitionLink>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <TransitionLink
                            href={`/artwork/${l.slug}`}
                            transition={{ label: l.title, variant: "artwork" }}
                            className="font-display text-lg leading-snug italic hover:underline"
                          >
                            {l.title}
                          </TransitionLink>
                          <p className="text-sm text-ink/60">
                            {l.kind === "original"
                              ? "Original · one of a kind"
                              : l.kind === "print"
                                ? "Signed print"
                                : "Handmade"}{" "}
                            · ships in {l.dispatchDays}
                          </p>
                        </div>
                        <p className="shrink-0 font-semibold tabular-nums">
                          {formatPKR(l.pricePKR * l.qty)}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        {canChange ? (
                          <div
                            className="inline-flex items-center rounded-full border border-ink/15"
                            role="group"
                            aria-label={`How many of ${l.title}`}
                          >
                            <button
                              type="button"
                              aria-label="One fewer"
                              disabled={l.qty <= 1}
                              onClick={() => setBagQty(l.slug, l.qty - 1)}
                              className="grid size-9 place-items-center rounded-full disabled:opacity-30"
                            >
                              <Minus size={15} />
                            </button>
                            <span
                              className="w-8 text-center text-sm font-semibold tabular-nums"
                              aria-live="polite"
                            >
                              {l.qty}
                            </span>
                            <button
                              type="button"
                              aria-label="One more"
                              disabled={l.qty >= l.stock}
                              onClick={() =>
                                setBagQty(l.slug, Math.min(l.stock, l.qty + 1))
                              }
                              className="grid size-9 place-items-center rounded-full disabled:opacity-30"
                            >
                              <Plus size={15} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-sm text-ink/50">1 piece</span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFromBag(l.slug)}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-ink/55 hover:text-ink"
                        >
                          <X size={15} aria-hidden /> Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <footer className="grid gap-1.5 border-t border-ink/10 pt-4 text-sm">
              <p className="flex justify-between">
                <span className="text-ink/60">Shipping (one parcel)</span>
                <span className="tabular-nums">
                  {g.shipping ? formatPKR(g.shipping) : "Free"}
                </span>
              </p>
              <p className="flex justify-between font-semibold">
                <span>Parcel total</span>
                <span className="tabular-nums">{formatPKR(g.total)}</span>
              </p>
              <p
                className={cn(
                  "mt-1 text-[0.8125rem]",
                  g.cod.ok ? "text-[#3f6b2a]" : "text-ink/60",
                )}
              >
                {g.cod.ok
                  ? "Cash on Delivery available for this parcel."
                  : g.cod.reason}
              </p>
            </footer>
          </section>
        ))}
      </div>

      <aside
        className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 lg:sticky lg:top-24"
        aria-label="Summary"
      >
        <h2 className="font-display text-2xl">Summary</h2>
        <dl className="mt-4 grid gap-2 text-[0.9375rem]">
          <div className="flex justify-between">
            <dt className="text-ink/60">
              {count} {count === 1 ? "piece" : "pieces"}
            </dt>
            <dd className="tabular-nums">{formatPKR(itemsTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink/60">
              Shipping ({groups.length}{" "}
              {groups.length === 1 ? "parcel" : "parcels"})
            </dt>
            <dd className="tabular-nums">
              {shippingTotal ? formatPKR(shippingTotal) : "Free"}
            </dd>
          </div>
          <div className="mt-2 flex justify-between border-t border-ink/10 pt-3 font-display text-2xl">
            <dt>Total</dt>
            <dd className="tabular-nums">
              {formatPKR(itemsTotal + shippingTotal)}
            </dd>
          </div>
        </dl>
        <Button href="/checkout" size="lg" variant="accent" className="mt-6 w-full">
          Checkout
        </Button>
        <p className="mt-3 text-center text-xs leading-relaxed text-ink/55">
          Each artist ships their own parcel. You&rsquo;ll choose Cash on
          Delivery or online payment at checkout.
        </p>
      </aside>
    </div>
  );
}
