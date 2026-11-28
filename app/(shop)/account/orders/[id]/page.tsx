import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Truck } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { BuyerOrderActions } from "@/components/shop/BuyerOrderActions";
import { OrderItems, StatusBadge, Timeline, formatDay, toLocalPhone } from "@/components/shop/OrderBits";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getOrder } from "@/lib/data/orders";
import { formatPKR } from "@/lib/money";

export const metadata: Metadata = {
  title: "Order",
  robots: { index: false },
};

/* ONE ORDER for the buyer (Stage 10c): items, timeline, tracking, cancel / received. */
export default function MyOrderPage({ params }: PageProps<"/account/orders/[id]">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-5xl">
        <TransitionLink href="/account/orders" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Your orders
        </TransitionLink>
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading the order…</p>}>
          <OrderContent params={params} />
        </Suspense>
      </Container>
    </section>
  );
}

const NEXT_STEP: Record<string, string> = {
  placed: "Waiting for the artist to confirm (they have 3 days). You can still cancel.",
  confirmed: "The artist is preparing your parcel. You can still cancel until it's dispatched.",
  dispatched: "Your parcel is on the way. Press “I received it” when it arrives.",
  delivered: "Delivered. We hope you love it!",
  refused: "The parcel was refused at delivery.",
};

async function OrderContent({ params }: { params: PageProps<"/account/orders/[id]">["params"] }) {
  const { id } = await params;
  const user = await requireUser(`/account/orders/${id}`);
  const o = await getOrder(id);
  if (!o || o.status === "awaiting_payment") notFound();
  // artists and admins may read it too, but this page is the buyer's
  if (o.buyerId !== user.id) notFound();

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-display-lg tabular-nums">{o.number}</h1>
        <StatusBadge status={o.status} buyerView />
      </div>
      <p className="mt-2 text-ink/65">
        From {o.artist.name}, {o.artist.city} · placed {formatDay(o.placedAt)}
      </p>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="grid gap-6">
          <div className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6">
            <p className="text-[0.9375rem]">
              {o.status === "cancelled"
                ? o.cancelReason ?? "This order was cancelled."
                : NEXT_STEP[o.status]}
              {o.refunded && " Your payment was refunded in full."}
            </p>
            {o.status === "dispatched" && o.courier && (
              <p className="mt-3 flex items-center gap-2 text-sm">
                <Truck size={16} aria-hidden /> {o.courier} · tracking number{" "}
                <span className="font-semibold tabular-nums select-all">{o.tracking}</span>
              </p>
            )}
            <div className="mt-4">
              <BuyerOrderActions orderId={o.id} status={o.status} online={o.method === "online"} />
            </div>
          </div>

          <section className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6" aria-label="Pieces">
            <OrderItems items={o.items} />
            <div className="grid gap-1.5 border-t border-ink/10 pt-4 text-sm">
              <p className="flex justify-between"><span className="text-ink/60">Shipping</span><span className="tabular-nums">{o.shipping ? formatPKR(o.shipping) : "Free"}</span></p>
              <p className="flex justify-between font-semibold"><span>Total</span><span className="tabular-nums">{formatPKR(o.total)}</span></p>
              <p className="flex justify-between"><span className="text-ink/60">Payment</span><span>{o.method === "cod" ? "Cash on Delivery" : o.refunded ? "Refunded" : "Paid online"}</span></p>
            </div>
          </section>
        </div>

        <aside className="grid gap-4">
          <div className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8">
            <h2 className="font-semibold">Timeline</h2>
            <div className="mt-4"><Timeline events={o.events} /></div>
          </div>
          <div className="rounded-[0.75rem] bg-paper p-6 text-sm ring-1 ring-ink/8">
            <h2 className="font-semibold">Delivering to</h2>
            <p className="mt-2 leading-relaxed text-ink/75">
              {o.ship.name}<br />{o.ship.address}<br />{o.ship.city}<br />{toLocalPhone(o.ship.phone)}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

