import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Artist dashboard",
  robots: { index: false },
};

/*
  ARTIST DASHBOARD — locked area (Stage 7c placeholder; built in Stage 8).
  Needs a login (checked on the server); the database rules separately make
  sure artists only ever see their own shop and artworks.
*/
export default function DashboardPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container>
        <p className="text-eyebrow text-ink/60">Artist dashboard</p>
        <Suspense fallback={<p className="mt-6 text-ink/60">Loading…</p>}>
          <DashboardContent />
        </Suspense>
      </Container>
    </section>
  );
}

async function DashboardContent() {
  const user = await requireUser("/dashboard");
  const supabase = await createClient();
  // RLS: only returns a shop that belongs to this person
  const { data: shop } = await supabase
    .from("artist_profiles")
    .select("name, verification_status")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <div className="mt-4 max-w-2xl">
      <h1 className="text-display-lg">
        {shop ? shop.name : "Your shop is coming"}
      </h1>
      <p className="text-lead mt-6 text-ink/70">
        {shop
          ? `Shop status: ${shop.verification_status}. Uploading artwork, orders and your commission balance arrive in the next stage.`
          : "Artist applications open in the next stage. You'll add your shop details, portfolio and a verified phone number here, then our team reviews them."}
      </p>
      <div className="mt-10">
        <Button href="/sell" variant="outline">
          How selling works
        </Button>
      </div>
    </div>
  );
}
