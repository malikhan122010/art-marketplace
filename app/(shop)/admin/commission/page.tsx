import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { StatementsReview } from "@/components/admin/StatementsReview";
import { dayName, getAdminStatements, monthName } from "@/lib/data/commission";
import { formatPKR } from "@/lib/money";

export const metadata: Metadata = {
  title: "Commission · Admin",
  robots: { index: false },
};

/* COMMISSION (Stage 10d): monthly Cash on Delivery statements, payments to check. */
export default function AdminCommissionPage() {
  return (
    <AdminShell path="/admin/commission" title="Commission">
      {async () => {
        const all = await getAdminStatements();
        const toCheck = all.filter((s) => s.status === "submitted");
        const unpaid = all.filter((s) => s.status === "open");
        const late = unpaid.filter((s) => s.daysLate > 0);
        return (
          <>
            <p className="mb-6 max-w-2xl text-ink/65">
              Online orders: commission is kept back automatically. Cash on Delivery: each artist pays last month&rsquo;s
              commission by the 10th and enters the transaction ID. Check it arrived, then press &ldquo;Payment
              received&rdquo;.
            </p>
            <dl className="mb-8 grid gap-4 sm:grid-cols-3">
              <Stat label="Payments to check" value={String(toCheck.length)} sub={formatPKR(toCheck.reduce((t, s) => t + s.commission, 0))} />
              <Stat label="Unpaid" value={String(unpaid.length)} sub={formatPKR(unpaid.reduce((t, s) => t + s.commission, 0))} />
              <Stat label="Late" value={String(late.length)} sub={formatPKR(late.reduce((t, s) => t + s.commission, 0))} />
            </dl>
            <StatementsReview
              rows={all.map((s) => ({
                id: s.id,
                monthLabel: monthName(s.month),
                dueLabel: dayName(s.dueDate),
                dueDate: s.dueDate,
                commission: s.commission,
                codOrders: s.codOrders,
                codSales: s.codSales,
                status: s.status,
                daysLate: s.daysLate,
                paidMethod: s.paidMethod,
                paidReference: s.paidReference,
                adminNote: s.adminNote,
                artist: { name: s.artist.name, slug: s.artist.slug, codBlocked: s.artist.codBlocked, paused: s.artist.paused },
              }))}
            />
          </>
        );
      }}
    </AdminShell>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8">
      <dt className="text-sm text-ink/60">{label}</dt>
      <dd className="mt-1 font-display text-3xl tabular-nums">{value}</dd>
      <dd className="text-sm text-ink/55 tabular-nums">{sub}</dd>
    </div>
  );
}
