import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, ExternalLink, Smartphone } from "lucide-react";
import { StatementCard } from "@/components/dashboard/StatementCard";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { toLocalPhone } from "@/components/shop/OrderBits";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { formatRate } from "@/lib/commission";
import { getMyApplication } from "@/lib/data/artist-application";
import { dayName, getMyEarnings, monthName } from "@/lib/data/commission";
import { getPlatformSettings } from "@/lib/data/settings";
import { formatPKR } from "@/lib/money";

export const metadata: Metadata = {
  title: "Earnings & commission",
  robots: { index: false },
};

/*
  EARNINGS (Stage 10d). Online sales: our commission is kept back
  automatically. Cash on Delivery: you collect the cash, so each month you
  pay the commission on that month's delivered COD orders by the 10th (D49).
*/
export default function EarningsPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-4xl">
        <TransitionLink href="/dashboard" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Dashboard
        </TransitionLink>
        <h1 className="text-display-lg mt-4">Earnings &amp; commission</h1>
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading…</p>}>
          <Content />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content() {
  const user = await requireUser("/dashboard/earnings");
  const mine = await getMyApplication(user.id);
  if (!mine || !["approved", "suspended"].includes(mine.shop.status)) redirect("/dashboard");
  const [e, settings] = await Promise.all([getMyEarnings(mine.shop.id), getPlatformSettings()]);
  const rate = formatRate(settings.commissionRate);
  const unpaid = e.statements.filter((s) => s.status === "open");
  const hasPayTo = e.payTo && (e.payTo.easypaisaNumber || e.payTo.linkUrl);

  return (
    <>
      <p className="mt-2 max-w-2xl text-ink/65">
        For online sales our {rate} commission is kept back automatically. For Cash on Delivery you collect the cash, so
        once a month you send us the {rate} on that month&rsquo;s delivered orders, by the 10th.
      </p>

      {(e.codBlocked || e.pausedForCommission) && (
        <div role="alert" className="mt-6 flex gap-3 rounded-[0.75rem] bg-madder/10 p-5 text-[0.9375rem] ring-1 ring-madder/30">
          <AlertTriangle aria-hidden size={20} className="mt-0.5 shrink-0 text-madder" />
          <p>
            {e.pausedForCommission
              ? "Your shop is paused because a commission payment is more than 60 days late. It comes back automatically as soon as we confirm your payment."
              : "Cash on Delivery is switched off for your pieces because a commission payment is more than 30 days late. It comes back as soon as we confirm your payment."}
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8">
          <p className="text-sm text-ink/60">This month so far · Cash on Delivery</p>
          <p className="mt-2 font-display text-3xl tabular-nums">{formatPKR(e.thisMonth.commission)}</p>
          <p className="mt-1 text-sm text-ink/60">
            commission on {e.thisMonth.codOrders} delivered {e.thisMonth.codOrders === 1 ? "order" : "orders"} (
            {formatPKR(e.thisMonth.codSales)} in sales). It goes on next month&rsquo;s statement.
          </p>
        </div>
        <div className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8">
          <p className="text-sm text-ink/60">Online sales · delivered</p>
          <p className="mt-2 font-display text-3xl tabular-nums">{formatPKR(e.online.sales - e.online.commission)}</p>
          <p className="mt-1 text-sm text-ink/60">
            yours from {formatPKR(e.online.sales)} in sales ({formatPKR(e.online.commission)} commission kept back). Payouts to
            your account start when online payments go live.
          </p>
        </div>
      </div>

      {unpaid.length > 0 && (
        <div className="mt-6 rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8">
          <h2 className="font-display text-2xl">How to pay</h2>
          {hasPayTo ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {e.payTo?.easypaisaNumber && (
                <div className="flex gap-3">
                  <Smartphone aria-hidden size={20} className="mt-0.5 shrink-0 text-ink/60" />
                  <div>
                    <p className="font-semibold">Easypaisa</p>
                    <p className="mt-1 text-lg tabular-nums select-all">{toLocalPhone(e.payTo.easypaisaNumber)}</p>
                    {e.payTo.easypaisaName && <p className="text-sm text-ink/60">Account name: {e.payTo.easypaisaName}</p>}
                  </div>
                </div>
              )}
              {e.payTo?.linkUrl && (
                <div className="flex gap-3">
                  <ExternalLink aria-hidden size={20} className="mt-0.5 shrink-0 text-ink/60" />
                  <div>
                    <p className="font-semibold">{e.payTo.linkLabel || "Pay online"}</p>
                    <a href={e.payTo.linkUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold underline underline-offset-4">
                      Open the payment page ↗
                    </a>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-ink/65">Payment details will appear here soon. Please contact us if a payment is due.</p>
          )}
          <p className="mt-4 text-sm text-ink/60">
            After paying, press &ldquo;I&rsquo;ve paid&rdquo; on the statement below and enter the transaction ID so we can match it.
          </p>
        </div>
      )}

      <h2 className="mt-10 font-display text-2xl">Monthly statements</h2>
      <div className="mt-4 grid gap-4">
        {e.statements.length ? (
          e.statements.map((s) => (
            <StatementCard
              key={s.id}
              rateLabel="commission owed"
              s={{
                id: s.id,
                monthLabel: monthName(s.month),
                dueLabel: dayName(s.dueDate),
                codOrders: s.codOrders,
                codSales: s.codSales,
                commission: s.commission,
                status: s.status,
                daysLate: s.daysLate,
                paidReference: s.paidReference,
                adminNote: s.adminNote,
              }}
            />
          ))
        ) : (
          <div className="rounded-[0.75rem] bg-paper p-8 text-center ring-1 ring-ink/8">
            <p className="font-display text-xl">No statements yet</p>
            <p className="mt-2 text-sm text-ink/65">
              On the 1st of each month, last month&rsquo;s delivered Cash on Delivery orders become a statement here.
            </p>
          </div>
        )}
      </div>
      <p className="mt-6 text-sm text-ink/60">
        Late payments: 30 days after the due date Cash on Delivery is switched off for your pieces; after 60 days the shop is
        paused. Both come back automatically once the payment is confirmed. Having trouble paying? Contact us before the due
        date and we can give you more time.
      </p>
    </>
  );
}
