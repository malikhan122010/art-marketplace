import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArtworkForm } from "@/components/dashboard/ArtworkForm";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyApplication } from "@/lib/data/artist-application";
import { getCategories } from "@/lib/data/artworks";
import { getPlatformSettings } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "Add artwork",
  robots: { index: false },
};

/* ADD ARTWORK (Stage 8c) */
export default function NewArtworkPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-3xl">
        <TransitionLink
          href="/dashboard/artworks"
          className="text-sm font-semibold text-ink/60 hover:text-ink"
        >
          ← Your artworks
        </TransitionLink>
        <h1 className="text-display-lg mt-4">Add an artwork</h1>
        <p className="text-lead mt-4 text-ink/70">
          Good photos sell art. Daylight, a plain wall, the whole piece in view.
        </p>
        <div className="mt-10">
          <Suspense fallback={<p className="text-ink/60">Loading…</p>}>
            <Content />
          </Suspense>
        </div>
      </Container>
    </section>
  );
}

async function Content() {
  const user = await requireUser("/dashboard/artworks/new");
  const [mine, categories, { commissionRate }] = await Promise.all([
    getMyApplication(user.id),
    getCategories(),
    getPlatformSettings(),
  ]);
  if (!mine || mine.shop.status !== "approved") redirect("/dashboard");
  return (
    <ArtworkForm
      rate={commissionRate}
      worlds={categories.map((c) => ({ slug: c.slug, name: c.name }))}
      defaults={{
        id: null,
        status: null,
        title: "",
        category_slug: mine.shop.artForms[0] ?? "paintings",
        craft: null,
        kind: "original",
        medium: "",
        dimensions: "",
        materials: [],
        year: new Date().getFullYear(),
        description: "",
        process: "",
        price_pkr: "",
        quantity: 1,
        shipping_fee_pkr: 0,
        dispatch_days: "3–5 working days",
        framing: "",
        cod_available: true,
        custom_orders: mine.shop.customOrders,
        mat: "ivory",
        palette: [],
        images: [],
      }}
    />
  );
}
