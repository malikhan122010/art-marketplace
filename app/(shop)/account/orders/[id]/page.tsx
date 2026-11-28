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
import { getMyReviewsForOrder } from "@/lib/data/reviews";
import { getIssueForOrder } from "@/lib/data/issues";
import { IssuePanel } from "@/components/issues/IssuePanel";
import { IssueReportForm } from "@/components/issues/IssueReportForm";
import { ReviewForm } from "@/components/shop/ReviewForm";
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
  const reviewable = o.status === "delivered" ? o.items.filter((i) => i.artworkId) : [];
  const [myReviews, issue] = await Promise.all([
    getMyReviewsForOrder(user.id, reviewable.map((i) => i.artworkId!)),
    o.status === "delivered" ? getIssueForOrder(o.id) : Promise.resolve(null),
  ]);
  const hoursLeft =
    o.status === "delivered" && o.deliveredAt
      ? Math.floor((new Date(o.deliveredAt).getTime() + 3 * 86400000 - new Date().getTime()) / 3600000)
      : 0;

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

          {issue ? (
            <IssuePanel issue={issue} role="buyer" />
          ) : (
            hoursLeft > 0 && (
              <div className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6">
                <IssueReportForm orderId={o.id} hoursLeft={hoursLeft} />
              </div>
            )
          )}

          {reviewable.length > 0 && (
            <section className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6" aria-labelledby="rev-h">
              <h2 id="rev-h" className="font-display text-xl">Share what you think</h2>
              <p className="mt-1 text-sm text-ink/60">Your review helps other collectors and the artist.</p>
              <ul className="mt-4 grid gap-5 divide-y divide-ink/8">
                {reviewable.map((i) => {
                  const r = myReviews.find((x) => x.artworkId === i.artworkId);
                  return (
                    <li key={i.slug} className="pt-4 first:pt-0">
                      <p className="font-display text-lg italic">{i.title}</p>
                      <ReviewForm
                        orderId={o.id}
                        artworkId={i.artworkId!}
                        title={i.title}
                        existing={
                          r
                            ? { rating: r.rating, text: r.text, photo: r.photo, status: r.status, hiddenReason: r.hiddenReason, reply: r.reply }
                            : null
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6" aria-label="Pieces">
            <OrderItems items={o.items} />
            <div className="grid gap-1.5 border-t border-ink/10 pt-4 text-sm">
              <p className="flex justify-between"><span className="text-ink/60">Shipping</span><span className="tabular-nums">{o.shipping ? formatPKR(o.shipping) : "Free"}</span></p>
              <p className="flex justify-between font-semibold"><span>Total</span><span className="tabular-nums">{formatPKR(o.total)}</span></p>
              {o.depositPkr > 0 && (
                <p className="flex justify-between"><span className="text-ink/60">Deposit paid online</span><span className="tabular-nums">− {formatPKR(o.depositPkr)}</span></p>
              )}
              {o.customRequestId && (
                <TransitionLink href={`/account/requests/${o.customRequestId}`} className="mt-1 justify-self-start font-semibold underline underline-offset-4">
                  See the custom request
                </TransitionLink>
              )}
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

