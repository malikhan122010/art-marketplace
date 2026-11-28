import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ArtworkForm } from "@/components/dashboard/ArtworkForm";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyApplication } from "@/lib/data/artist-application";
import { getCategories } from "@/lib/data/artworks";
import { getMyArtwork } from "@/lib/data/my-artworks";
import { getPlatformSettings } from "@/lib/data/settings";
import { listingReasonsFor } from "@/lib/listing-reasons";

export const metadata: Metadata = {
  title: "Edit artwork",
  robots: { index: false },
};

/* EDIT ARTWORK (Stage 8c). Only the artist's own listings (checked by the database too). */
export default function EditArtworkPage({
  params,
}: PageProps<"/dashboard/artworks/[id]">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-3xl">
        <TransitionLink
          href="/dashboard/artworks"
          className="text-sm font-semibold text-ink/60 hover:text-ink"
        >
          ← Your artworks
        </TransitionLink>
        <Suspense fallback={<p className="mt-6 text-ink/60">Loading…</p>}>
          <Content params={params} />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content({
  params,
}: {
  params: PageProps<"/dashboard/artworks/[id]">["params"];
}) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/artworks/${id}`);
  const [mine, art, categories, { commissionRate }] = await Promise.all([
    getMyApplication(user.id),
    getMyArtwork(user.id, id),
    getCategories(),
    getPlatformSettings(),
  ]);
  if (!mine || mine.shop.status !== "approved") redirect("/dashboard");
  if (!art || ["rejected", "sold", "archived"].includes(art.status)) notFound();
  const reasons = listingReasonsFor(art.review_reasons);

  return (
    <>
      <h1 className="text-display-lg mt-4">{art.title || "Untitled draft"}</h1>
      {art.status === "pending_review" && (
        <p className="mt-3 text-ink/65">
          In review. You can still make changes.
        </p>
      )}
      {art.status === "changes_requested" &&
        (reasons.length > 0 || art.review_note) && (
          <div className="mt-6 rounded-[0.75rem] bg-saffron/15 p-5 ring-1 ring-saffron/40">
            <p className="font-semibold">
              Please fix the following, then send it again:
            </p>
            <ul className="mt-3 grid gap-2 text-[0.9375rem]">
              {reasons.map((r) => (
                <li key={r.key}>
                  <span className="font-semibold">{r.label}.</span>{" "}
                  <span className="text-ink/70">{r.fix}</span>
                </li>
              ))}
            </ul>
            {art.review_note && (
              <p className="mt-3 whitespace-pre-line">
                Note from our team: {art.review_note}
              </p>
            )}
          </div>
        )}
      <div className="mt-10">
        <ArtworkForm
          rate={commissionRate}
          worlds={categories.map((c) => ({ slug: c.slug, name: c.name }))}
          defaults={{
            id: art.id,
            status: art.status,
            title: art.title,
            category_slug: art.category_slug,
            craft: art.craft,
            kind: art.kind,
            medium: art.medium,
            dimensions: art.dimensions,
            materials: art.materials,
            year: art.year,
            description: art.description,
            process: art.process,
            price_pkr: art.price_pkr,
            quantity: art.quantity,
            shipping_fee_pkr: art.shipping_fee_pkr,
            dispatch_days: art.dispatch_days,
            framing: art.framing,
            cod_available: art.cod_available,
            custom_orders: art.custom_orders,
            mat: art.mat,
            palette: art.palette,
            images: art.images,
          }}
        />
      </div>
    </>
  );
}
