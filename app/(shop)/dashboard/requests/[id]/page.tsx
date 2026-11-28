import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BriefCard, CustomStatusBadge, OPEN_STATUSES, QuoteCard } from "@/components/custom/CustomBits";
import { ArtistCustomPanel } from "@/components/custom/CustomPanels";
import { CustomThread } from "@/components/custom/CustomThread";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyApplication } from "@/lib/data/artist-application";
import { getCustomRequest } from "@/lib/data/custom";

export const metadata: Metadata = {
  title: "Custom request",
  robots: { index: false },
};

/* ONE CUSTOM REQUEST for the artist (Stage 11c). */
export default function ShopRequestPage({ params }: PageProps<"/dashboard/requests/[id]">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-5xl">
        <TransitionLink href="/dashboard/requests" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Custom requests
        </TransitionLink>
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading…</p>}>
          <Content params={params} />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content({ params }: { params: PageProps<"/dashboard/requests/[id]">["params"] }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/requests/${id}`);
  const mine = await getMyApplication(user.id);
  if (!mine || !["approved", "suspended"].includes(mine.shop.status)) redirect("/dashboard");
  const r = await getCustomRequest(id);
  if (!r || r.artist.slug !== mine.shop.slug) notFound();
  const buyerName = "the buyer";

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-display-lg">{r.title}</h1>
        <CustomStatusBadge status={r.status} view="artist" />
      </div>
      <p className="mt-2 text-ink/65">{r.number}</p>
      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="grid gap-6">
          <ArtistCustomPanel r={r} buyerName={buyerName} />
          <CustomThread requestId={r.id} updates={r.updates} me="artist" otherName="Buyer" open={OPEN_STATUSES.includes(r.status)} />
        </div>
        <aside className="grid gap-4">
          <BriefCard r={r} />
          <QuoteCard r={r} />
        </aside>
      </div>
    </>
  );
}
