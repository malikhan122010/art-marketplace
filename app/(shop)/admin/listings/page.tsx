import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { ListingReview } from "@/components/admin/ListingReview";
import { getPendingListings } from "@/lib/data/admin-review";
import { getCategories } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "New listings · Admin",
  robots: { index: false },
};

/* NEW LISTINGS (Stage 8c queue, own page from Stage 9). */
export default function ListingsPage() {
  return (
    <AdminShell path="/admin/listings" title="New listings">
      {async () => {
        const [listings, categories] = await Promise.all([
          getPendingListings(),
          getCategories(),
        ]);
        const worldNames = Object.fromEntries(
          categories.map((c) => [c.slug, c.name]),
        );
        return (
          <section>
            <p className="max-w-2xl text-ink/65">
              Every artwork is checked before it goes live, and again if the
              artist changes its photos or details.
            </p>
            <div className="mt-6 grid gap-6">
              {listings.length === 0 ? (
                <p className="rounded-[0.75rem] bg-paper p-6 text-ink/60 ring-1 ring-ink/8">
                  No listings waiting.
                </p>
              ) : (
                listings.map((item) => (
                  <ListingReview
                    key={item.id}
                    item={item}
                    worldNames={worldNames}
                  />
                ))
              )}
            </div>
          </section>
        );
      }}
    </AdminShell>
  );
}
