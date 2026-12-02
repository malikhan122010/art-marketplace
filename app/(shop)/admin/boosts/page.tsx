import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { BoostsReview } from "@/components/admin/BoostsReview";
import { boostDate, getAdminBoosts } from "@/lib/data/boosts";
import { formatPKR } from "@/lib/money";

export const metadata: Metadata = {
  title: "Boosts · Admin",
  robots: { index: false },
};

/* BOOSTS (D75): check the Easypaisa payment, then approve or reject. */
export default function AdminBoostsPage() {
  return (
    <AdminShell path="/admin/boosts" title="Boosts">
      {async () => {
        const { waiting, recent } = await getAdminBoosts();
        return (
          <div className="grid gap-12">
            <section>
              <h2 className="font-display text-2xl">Waiting for a check</h2>
              <p className="mt-1 text-sm text-ink/65">Look for each transaction ID in the Easypaisa account before approving.</p>
              <div className="mt-4">
                <BoostsReview
                  rows={waiting.map((b) => ({
                    id: b.id,
                    title: b.title,
                    slug: b.slug,
                    image: b.image,
                    artist: b.artist.name,
                    price: b.price,
                    days: b.days,
                    reference: b.reference,
                    sentLabel: boostDate(b.createdAt),
                  }))}
                />
              </div>
            </section>
            {recent.length > 0 && (
              <section>
                <h2 className="font-display text-2xl">Recent decisions</h2>
                <ul className="mt-4 divide-y divide-ink/10 rounded-[0.75rem] bg-paper ring-1 ring-ink/8">
                  {recent.map((b) => (
                    <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-3.5 text-sm">
                      <span className="font-semibold">
                        {b.title} <span className="font-normal text-ink/60">· {b.artist.name}</span>
                      </span>
                      <span className="text-ink/65">
                        {formatPKR(b.price)} · ref {b.reference}
                      </span>
                      <span className="w-full text-ink/65 sm:w-auto">
                        {b.status === "active"
                          ? `Promoted ${boostDate(b.startsAt!)} to ${boostDate(b.endsAt!)}`
                          : `Rejected${b.adminNote ? `: ${b.adminNote}` : ""}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        );
      }}
    </AdminShell>
  );
}
