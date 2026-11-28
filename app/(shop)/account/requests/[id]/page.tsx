import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BriefCard, CustomStatusBadge, OPEN_STATUSES, QuoteCard } from "@/components/custom/CustomBits";
import { BuyerCustomPanel } from "@/components/custom/CustomPanels";
import { CustomThread } from "@/components/custom/CustomThread";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyAddresses } from "@/lib/data/addresses";
import { getCustomRequest } from "@/lib/data/custom";
import { getPlatformSettings } from "@/lib/data/settings";
import { getMyVerifiedPhones } from "@/lib/data/phones";
import { formatPKR } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Custom request",
  robots: { index: false },
};

/* ONE CUSTOM REQUEST for the buyer (Stage 11c). */
export default function MyRequestPage({ params }: PageProps<"/account/requests/[id]">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-5xl">
        <TransitionLink href="/account/requests" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Custom requests
        </TransitionLink>
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading…</p>}>
          <Content params={params} />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content({ params }: { params: PageProps<"/account/requests/[id]">["params"] }) {
  const { id } = await params;
  const user = await requireUser(`/account/requests/${id}`);
  const r = await getCustomRequest(id);
  if (!r || r.buyerId !== user.id) notFound();

  let cod: { ok: boolean; reason?: string } = { ok: true };
  let verifiedPhones: string[] = [];
  let initialShip = { name: user.fullName ?? "", phone: toLocal(user.phone ?? ""), city: r.shipCity ?? "", address: "" };
  if (r.status === "ready" && r.quote) {
    const supabase = await createClient();
    const [settings, addresses, { data: shop }, phones] = await Promise.all([
      getPlatformSettings(),
      getMyAddresses(),
      supabase.from("artist_profiles").select("cod_blocked").eq("slug", r.artist.slug).maybeSingle(),
      getMyVerifiedPhones(),
    ]);
    verifiedPhones = phones;
    const due = r.quote.price - (r.depositStatus === "paid" ? r.quote.deposit : 0) + r.quote.shipping;
    cod = shop?.cod_blocked
      ? { ok: false, reason: "Not available from this artist right now." }
      : due > settings.codMaxPKR
        ? { ok: false, reason: `Over the ${formatPKR(settings.codMaxPKR)} Cash on Delivery limit.` }
        : { ok: true };
    const def = addresses.find((a) => a.isDefault) ?? addresses[0];
    if (def) initialShip = { name: def.name, phone: toLocal(def.phone), city: def.city, address: def.address };
  }

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-display-lg">{r.title}</h1>
        <CustomStatusBadge status={r.status} view="buyer" />
      </div>
      <p className="mt-2 text-ink/65">
        {r.number} · with{" "}
        <TransitionLink href={`/artists/${r.artist.slug}`} className="font-semibold underline-offset-4 hover:underline">
          {r.artist.name}
        </TransitionLink>
      </p>
      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="grid gap-6">
          <BuyerCustomPanel r={r} cod={cod} initialShip={initialShip} verifiedPhones={verifiedPhones} />
          <CustomThread requestId={r.id} updates={r.updates} me="buyer" otherName={r.artist.name} open={OPEN_STATUSES.includes(r.status)} />
        </div>
        <aside className="grid gap-4">
          <QuoteCard r={r} />
          <BriefCard r={r} />
        </aside>
      </div>
    </>
  );
}

function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}
