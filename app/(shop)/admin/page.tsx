import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationReview } from "@/components/admin/ApplicationReview";
import { ListingReview } from "@/components/admin/ListingReview";
import { PurgeButton } from "@/components/admin/PurgeButton";
import { Container } from "@/components/ui/Container";
import { requireAdmin } from "@/lib/auth";
import { formatRate } from "@/lib/commission";
import {
  getApplications,
  getDueVerificationFiles,
  getPendingListings,
} from "@/lib/data/admin-review";
import { getCategories } from "@/lib/data/artworks";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/*
  ADMIN AREA — admins only (Stage 8d: overview + artist applications queue;
  listings queue arrives with artwork upload in 8c; the full panel in Stage 9).
  Not logged in → login page. Logged in but not an admin → "page not found".
  Every admin change is checked again by the database (private.is_admin()).
*/
export default function AdminPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container>
        <p className="text-eyebrow text-ink/60">Admin</p>
        <Suspense fallback={<p className="mt-6 text-ink/60">Loading…</p>}>
          <AdminContent />
        </Suspense>
      </Container>
    </section>
  );
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

async function AdminContent() {
  await requireAdmin("/admin");
  const supabase = await createClient();
  const [
    { data: settings },
    artists,
    artworks,
    people,
    pending,
    decided,
    due,
    categories,
    listings,
  ] = await Promise.all([
    supabase
      .from("platform_settings")
      .select("commission_rate")
      .eq("id", 1)
      .single(),
    supabase
      .from("artist_profiles")
      .select("id", { count: "exact", head: true })
      .eq("verification_status", "approved"),
    supabase
      .from("artworks")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    getApplications("pending"),
    getApplications("decided"),
    getDueVerificationFiles(),
    getCategories(),
    getPendingListings(),
  ]);
  const worldNames = Object.fromEntries(
    categories.map((c) => [c.slug, c.name]),
  );

  const stats = [
    ["Accounts", people.count ?? 0],
    ["Approved artists", artists.count ?? 0],
    ["Live artworks", artworks.count ?? 0],
    [
      "Commission",
      settings ? formatRate(Number(settings.commission_rate)) : "–",
    ],
  ] as const;

  const label: Record<string, string> = {
    approved: "Approved",
    changes_requested: "Changes asked",
    rejected: "Not approved",
    pending: "Re-sent",
  };

  return (
    <div className="mt-4">
      <h1 className="text-display-lg">Gallery overview</h1>
      <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map(([k, v]) => (
          <div
            key={k}
            className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8"
          >
            <dt className="text-sm text-ink/60">{k}</dt>
            <dd className="mt-1 font-display text-3xl tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-16" aria-labelledby="queue">
        <h2 id="queue" className="font-display text-3xl">
          Artist applications{" "}
          <span className="text-ink/45">({pending.length})</span>
        </h2>
        <p className="mt-2 max-w-2xl text-ink/65">
          Review the work and the ID check, call the artist to confirm their
          number, then decide. Approving makes their shop live in the gallery;
          they can then add artworks (each reviewed too).
        </p>
        <div className="mt-8 grid gap-6">
          {pending.length === 0 ? (
            <p className="rounded-[0.75rem] bg-paper p-6 text-ink/60 ring-1 ring-ink/8">
              No applications waiting. 🎨
            </p>
          ) : (
            pending.map((item) => (
              <ApplicationReview
                key={item.artistId}
                item={item}
                worldNames={worldNames}
              />
            ))
          )}
        </div>
      </section>

      <section className="mt-16" aria-labelledby="listings">
        <h2 id="listings" className="font-display text-3xl">
          New listings <span className="text-ink/45">({listings.length})</span>
        </h2>
        <p className="mt-2 max-w-2xl text-ink/65">
          Every artwork is checked before it goes live, and again if the artist
          changes its photos or details.
        </p>
        <div className="mt-8 grid gap-6">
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

      {decided.length > 0 && (
        <section className="mt-16" aria-labelledby="decided">
          <h2 id="decided" className="font-display text-2xl">
            Recently decided
          </h2>
          <ul className="mt-4 divide-y divide-ink/10 rounded-[0.75rem] bg-paper ring-1 ring-ink/8">
            {decided.map((d) => (
              <li
                key={d.artistId}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <span>
                  <span className="font-semibold">{d.name}</span>{" "}
                  <span className="text-sm text-ink/55">/artists/{d.slug}</span>
                </span>
                <span className="text-sm text-ink/65">
                  {label[d.status] ?? d.status}
                  {d.decidedAt ? ` · ${fmt(d.decidedAt)}` : ""}
                  {d.filesDeleted ? " · ID files deleted" : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16" aria-labelledby="privacy">
        <h2 id="privacy" className="font-display text-2xl">
          ID files
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink/65">
          CNIC and selfie files are deleted 30 days after a decision (approve or
          reject).
        </p>
        <div className="mt-4">
          {due.length > 0 ? (
            <PurgeButton count={due.length} />
          ) : (
            <p className="text-sm text-ink/55">Nothing due for deletion.</p>
          )}
        </div>
      </section>
    </div>
  );
}
