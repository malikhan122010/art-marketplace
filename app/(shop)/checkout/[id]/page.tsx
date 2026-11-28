import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CheckCircle2, Truck, XCircle } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { StatusBadge } from "@/components/shop/OrderBits";
import { TestPayment } from "@/components/shop/TestPayment";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getCheckout } from "@/lib/data/orders";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
};

/*
  ORDER PAGE for one checkout (Stage 10b). Online orders that aren't paid yet
  show the test payment box; afterwards (or for Cash on Delivery) it's the
  confirmation with one parcel per artist. Only the buyer can open it (the
  database rules return nothing to anyone else → "not found").
*/
export default function CheckoutOrderPage({ params }: PageProps<"/checkout/[id]">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-14 lg:py-20">
      <Container>
        <Suspense fallback={<p className="text-ink/60">Loading your order…</p>}>
          <OrderContent params={params} />
        </Suspense>
      </Container>
    </section>
  );
}

async function OrderContent({ params }: { params: PageProps<"/checkout/[id]">["params"] }) {
  const { id } = await params;
  await requireUser(`/checkout/${id}`);
  const c = await getCheckout(id);
  if (!c) notFound();

  const awaiting = c.method === "online" && c.paymentStatus === "awaiting";
  const failed = c.paymentStatus === "failed" || c.paymentStatus === "cancelled";
  const placed = c.method === "cod" || c.paymentStatus === "paid";

  return (
    <>
      <p className="text-eyebrow text-ink/60">
        {c.orders.length === 1 ? `Order ${c.orders[0].number}` : `${c.orders.length} orders`}
      </p>
      <h1 className="text-display-lg mt-3">
        {awaiting ? "Almost there" : failed ? "Payment didn’t go through" : "Thank you!"}
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-ink/70">
        {awaiting
          ? "Your pieces are held for you for 30 minutes while you pay."
          : failed
            ? c.paymentStatus === "cancelled"
              ? "The 30 minutes ran out, so the pieces went back on sale. Nothing was charged."
              : "Nothing was charged and the pieces went back on sale. You can try again from your bag."
            : c.method === "cod"
              ? `Your order is placed. Please keep ${formatPKR(c.grandTotal)} in cash ready for the courier.`
              : "Your payment is received and your order is placed."}
      </p>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="grid gap-6">
          {awaiting && <TestPayment checkoutId={c.id} total={c.grandTotal} expiresAt={c.expiresAt} />}
          {placed && (
            <div className="flex gap-4 rounded-[0.75rem] bg-pista/20 p-5 ring-1 ring-pista/50">
              <CheckCircle2 aria-hidden className="mt-0.5 shrink-0 text-[#3f6b2a]" size={22} />
              <p className="text-[0.9375rem]">
                {c.orders.length > 1
                  ? `Each of the ${c.orders.length} artists now prepares their own parcel. `
                  : "The artist now prepares your parcel. "}
                You can cancel until it&rsquo;s dispatched.
              </p>
            </div>
          )}
          {failed && (
            <div className="flex gap-4 rounded-[0.75rem] bg-madder/8 p-5 ring-1 ring-madder/25">
              <XCircle aria-hidden className="mt-0.5 shrink-0 text-madder" size={22} />
              <div>
                <p className="text-[0.9375rem]">These orders were cancelled.</p>
                <div className="mt-4"><Button href="/explore" variant="outline">Back to the gallery</Button></div>
              </div>
            </div>
          )}

          {c.orders.map((o) => (
            <section key={o.id} className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6" aria-label={`Order ${o.number}`}>
              <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink/10 pb-4">
                <p>
                  <span className="text-sm text-ink/55">From </span>
                  <span className="font-display text-xl">{o.artist.name}</span>
                </p>
                <p className="flex items-center gap-2 text-sm">
                  <span className="font-semibold tabular-nums">{o.number}</span>
                  <StatusBadge status={o.status} buyerView />
                </p>
              </header>
              <ul className="divide-y divide-ink/8">
                {o.items.map((i) => (
                  <li key={i.slug} className="flex items-center gap-4 py-4">
                    <span className={cn("relative size-20 shrink-0 rounded-[0.375rem] p-2", i.mat === "charcoal" ? "bg-mat-charcoal" : i.mat === "stone" ? "bg-mat-stone" : "bg-mat-ivory")}>
                      {i.image && (
                        <span className="relative block size-full">
                          <Image src={i.image} alt="" fill sizes="80px" className="object-contain" />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg italic">{i.title}</span>
                      {i.qty > 1 && <span className="text-sm text-ink/55">× {i.qty}</span>}
                    </span>
                    <span className="tabular-nums">{formatPKR(i.price * i.qty)}</span>
                  </li>
                ))}
              </ul>
              <footer className="grid gap-1.5 border-t border-ink/10 pt-4 text-sm">
                <p className="flex justify-between"><span className="text-ink/60">Shipping</span><span className="tabular-nums">{o.shipping ? formatPKR(o.shipping) : "Free"}</span></p>
                <p className="flex justify-between font-semibold"><span>Order total</span><span className="tabular-nums">{formatPKR(o.total)}</span></p>
                {o.depositPkr > 0 && (
                  <p className="flex justify-between"><span className="text-ink/60">Deposit already paid</span><span className="tabular-nums">− {formatPKR(o.depositPkr)}</span></p>
                )}
                {o.cancelReason && <p className="text-ink/60">{o.cancelReason}</p>}
                {o.status !== "awaiting_payment" && (
                  <TransitionLink href={`/account/orders/${o.id}`} className="mt-2 justify-self-start font-semibold underline underline-offset-4">
                    Follow this order
                  </TransitionLink>
                )}
              </footer>
            </section>
          ))}
        </div>

        <aside className="grid gap-4 lg:sticky lg:top-24">
          <div className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8">
            <h2 className="font-display text-2xl">Summary</h2>
            <dl className="mt-4 grid gap-2 text-[0.9375rem]">
              <div className="flex justify-between"><dt className="text-ink/60">Pieces</dt><dd className="tabular-nums">{formatPKR(c.itemsTotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/60">Shipping</dt><dd className="tabular-nums">{c.shippingTotal ? formatPKR(c.shippingTotal) : "Free"}</dd></div>
              <div className="mt-2 flex justify-between border-t border-ink/10 pt-3 font-display text-2xl"><dt>Total</dt><dd className="tabular-nums">{formatPKR(c.grandTotal)}</dd></div>
              <div className="mt-1 flex justify-between text-sm"><dt className="text-ink/60">Payment</dt><dd>{c.method === "cod" ? "Cash on Delivery" : c.paymentStatus === "paid" ? "Paid online" : "Online"}</dd></div>
            </dl>
          </div>
          <div className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 text-sm">
            <h2 className="flex items-center gap-2 font-semibold"><Truck size={16} aria-hidden /> Delivering to</h2>
            <p className="mt-2 leading-relaxed text-ink/75">
              {c.ship.name}<br />{c.ship.address}<br />{c.ship.city}<br />{toLocal(c.ship.phone)}
            </p>
            {c.ship.notes && <p className="mt-2 text-ink/60">Note: {c.ship.notes}</p>}
          </div>
        </aside>
      </div>
    </>
  );
}

function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}
