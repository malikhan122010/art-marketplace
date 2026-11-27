import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/Container";
import { requireAdmin } from "@/lib/auth";
import { formatRate } from "@/lib/commission";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/*
  ADMIN AREA — locked to admins (Stage 7c placeholder; built in Stage 9).
  Not logged in → login page. Logged in but not an admin → "page not found",
  so the area's existence isn't advertised. Every admin change is also
  checked by the database rules (is_admin()).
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

async function AdminContent() {
  await requireAdmin("/admin");
  const supabase = await createClient();
  const [{ data: settings }, artists, artworks, people] = await Promise.all([
    supabase
      .from("platform_settings")
      .select("commission_rate")
      .eq("id", 1)
      .single(),
    supabase
      .from("artist_profiles")
      .select("id", { count: "exact", head: true }),
    supabase.from("artworks").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
  ]);

  const stats = [
    ["Accounts", people.count ?? 0],
    ["Artists", artists.count ?? 0],
    ["Artworks", artworks.count ?? 0],
    [
      "Commission",
      settings ? formatRate(Number(settings.commission_rate)) : "–",
    ],
  ] as const;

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
      <p className="mt-10 max-w-2xl text-ink/70">
        Approving artists and listings, changing the commission and reviewing
        orders arrive in Stage 9.
      </p>
    </div>
  );
}
