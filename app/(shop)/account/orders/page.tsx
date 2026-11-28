import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { formatDay, matBg, StatusBadge } from "@/components/shop/OrderBits";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyOrders } from "@/lib/data/orders";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Your orders",
  robots: { index: false },
};

/* YOUR ORDERS (Stage 10c): one row per artist parcel, newest first. */
export default function MyOrdersPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-4xl">
        <TransitionLink href="/account" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Your account
        </TransitionLink>
        <h1 className="text-display-lg mt-4">Your orders</h1>
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading your orders…</p>}>
          <OrdersList />
        </Suspense>
      </Container>
    </section>
  );
}

async function OrdersList() {
  const user = await requireUser("/account/orders");
  const orders = await getMyOrders(user.id);
  if (!orders.length) {
    return (
      <div className="mt-8 rounded-[0.75rem] bg-paper p-10 text-center ring-1 ring-ink/8">
        <p className="font-display text-2xl">No orders yet</p>
        <p className="mt-2 text-ink/65">When you buy a piece, you can follow it here until it reaches you.</p>
        <div className="mt-6">
          <Button href="/explore" variant="accent">Explore the gallery</Button>
        </div>
      </div>
    );
  }
  return (
    <ul className="mt-8 grid gap-4">
      {orders.map((o) => (
        <li key={o.id}>
          <TransitionLink
            href={`/account/orders/${o.id}`}
            className="flex items-center gap-4 rounded-[0.75rem] bg-paper p-4 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)] sm:p-5"
          >
            <span className="flex shrink-0 -space-x-6">
              {o.items.slice(0, 3).map((i) => (
                <span key={i.slug} className={cn("relative size-16 rounded-[0.375rem] p-1.5 ring-2 ring-paper", matBg(i.mat))}>
                  {i.image && (
                    <span className="relative block size-full">
                      <Image src={i.image} alt="" fill sizes="64px" className="object-contain" />
                    </span>
                  )}
                </span>
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold tabular-nums">{o.number}</span>
                <StatusBadge status={o.status} buyerView />
              </span>
              <span className="mt-1 block truncate text-sm text-ink/65">
                {o.items.map((i) => i.title).join(", ")} · from {o.artist.name}
              </span>
              <span className="mt-0.5 block text-xs text-ink/50">
                {formatDay(o.placedAt)} · {o.method === "cod" ? "Cash on Delivery" : "Paid online"}
              </span>
            </span>
            <span className="hidden font-semibold tabular-nums sm:block">{formatPKR(o.total)}</span>
            <ChevronRight size={18} aria-hidden className="shrink-0 text-ink/40" />
          </TransitionLink>
        </li>
      ))}
    </ul>
  );
}
