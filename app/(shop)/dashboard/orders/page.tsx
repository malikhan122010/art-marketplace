import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArtistOrderCard } from "@/components/dashboard/ArtistOrderCard";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { formatDay } from "@/components/shop/OrderBits";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyApplication } from "@/lib/data/artist-application";
import { getShopOrders } from "@/lib/data/orders";
import { getShopIssues, OPEN_ISSUE } from "@/lib/data/issues";
import { IssuePanel } from "@/components/issues/IssuePanel";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false },
};

/*
  ORDERS for the artist (Stage 10c), in four tabs that follow the work:
  New (confirm within 3 days) → To dispatch → On the way → Done.
*/

const TABS = [
  { key: "new", label: "New", statuses: ["placed"] },
  { key: "dispatch", label: "To dispatch", statuses: ["confirmed"] },
  { key: "shipped", label: "On the way", statuses: ["dispatched"] },
  { key: "done", label: "Done", statuses: ["delivered", "cancelled", "refused"] },
] as const;

export default function ShopOrdersPage({ searchParams }: PageProps<"/dashboard/orders">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-5xl">
        <TransitionLink href="/dashboard" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Dashboard
        </TransitionLink>
        <h1 className="text-display-lg mt-4">Orders</h1>
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading orders…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/dashboard/orders">["searchParams"] }) {
  const user = await requireUser("/dashboard/orders");
  const mine = await getMyApplication(user.id);
  if (!mine || !["approved", "suspended"].includes(mine.shop.status)) redirect("/dashboard");
  const [orders, { tab: rawTab }, issues] = await Promise.all([
    getShopOrders(mine.shop.id),
    searchParams,
    getShopIssues(mine.shop.id),
  ]);
  const openIssues = issues.filter((i) => OPEN_ISSUE.includes(i.status));
  const counts = Object.fromEntries(
    TABS.map((t) => [t.key, orders.filter((o) => (t.statuses as readonly string[]).includes(o.status)).length]),
  );
  const tab =
    TABS.find((t) => t.key === rawTab) ??
    TABS.find((t) => t.key !== "done" && counts[t.key] > 0) ??
    TABS[0];
  const list = orders.filter((o) => (tab.statuses as readonly string[]).includes(o.status));

  return (
    <>
      <p className="mt-2 text-ink/65">
        Confirm new orders within 3 days, then pack, book a courier and add the tracking number.
      </p>
      {openIssues.length > 0 && (
        <section className="mt-8 grid gap-4" aria-labelledby="problems-h">
          <h2 id="problems-h" className="font-display text-2xl text-madder">
            Problems to handle ({openIssues.length})
          </h2>
          {openIssues.map((i) => (
            <IssuePanel key={i.id} issue={i} role="artist" />
          ))}
        </section>
      )}
      <nav aria-label="Order status" className="mt-8 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <TransitionLink
            key={t.key}
            href={`/dashboard/orders?tab=${t.key}`}
            aria-current={t.key === tab.key ? "page" : undefined}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
              t.key === tab.key ? "bg-ink text-paper" : "bg-paper text-ink/70 ring-1 ring-ink/10 hover:text-ink",
            )}
          >
            {t.label}
            {t.key !== "done" && counts[t.key] > 0 && (
              <span
                className={cn(
                  "grid min-w-5 place-items-center rounded-full px-1.5 text-xs tabular-nums",
                  t.key === tab.key ? "bg-paper/20" : "bg-saffron/40",
                )}
              >
                {counts[t.key]}
              </span>
            )}
          </TransitionLink>
        ))}
      </nav>

      <div className="mt-6 grid gap-5">
        {list.length ? (
          list.map((o) => <ArtistOrderCard key={o.id} order={o} placedLabel={`Placed ${formatDay(o.placedAt)}`} />)
        ) : (
          <div className="rounded-[0.75rem] bg-paper p-10 text-center ring-1 ring-ink/8">
            <p className="font-display text-2xl">Nothing here right now</p>
            <p className="mt-2 text-ink/65">
              {tab.key === "new" ? "New orders appear here as soon as a buyer places them." : "Orders move here as you work through them."}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
