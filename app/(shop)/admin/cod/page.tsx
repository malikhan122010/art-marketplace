import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { PhoneTable, RefusalQueue } from "@/components/admin/RefusalsReview";
import { getAdminRefusals } from "@/lib/data/refusals";
import { formatPKR } from "@/lib/money";

export const metadata: Metadata = {
  title: "COD refusals · Admin",
  robots: { index: false },
};

/* COD REFUSALS (Stage 12b, D53): review refused parcels; 3 confirmed → online only. */
export default function AdminCodPage() {
  return (
    <AdminShell path="/admin/cod" title="COD refusals">
      {async () => {
        const { toReview, phones, recent } = await getAdminRefusals();
        return (
          <>
            <p className="mb-6 max-w-2xl text-ink/65">
              When an artist reports a Cash on Delivery parcel as refused, it appears here. Confirm it if the buyer really
              refused; dismiss it if it wasn&rsquo;t their fault. After 3 confirmed refusals a phone number can only pay
              online, until you reset it.
            </p>
            <h2 className="mb-4 font-display text-2xl">To review ({toReview.length})</h2>
            <RefusalQueue rows={toReview} />
            <h2 className="mt-10 mb-4 font-display text-2xl">Numbers</h2>
            <PhoneTable phones={phones} />
            {recent.length > 0 && (
              <>
                <h2 className="mt-10 mb-4 font-display text-2xl">History</h2>
                <ul className="divide-y divide-ink/10 rounded-[0.75rem] bg-paper text-sm ring-1 ring-ink/8">
                  {recent.map((r) => (
                    <li key={r.id} className="flex flex-wrap justify-between gap-2 px-5 py-3">
                      <span>
                        <span className="font-semibold tabular-nums">{r.phone}</span> · order {r.orderNumber} · {formatPKR(r.amount)}
                        {r.adminNote ? <span className="text-ink/60"> · {r.adminNote}</span> : null}
                      </span>
                      <span className="capitalize text-ink/60">{r.status}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        );
      }}
    </AdminShell>
  );
}
