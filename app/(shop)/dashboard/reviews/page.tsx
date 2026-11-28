import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { ReviewCards } from "@/components/shop/ReviewCards";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyApplication } from "@/lib/data/artist-application";
import { getShopReviews } from "@/lib/data/reviews";

export const metadata: Metadata = {
  title: "Reviews",
  robots: { index: false },
};

/* REVIEWS of the artist's work (Stage 11b): read them and reply once to each. */
export default function ShopReviewsPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-4xl">
        <TransitionLink href="/dashboard" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Dashboard
        </TransitionLink>
        <h1 className="text-display-lg mt-4">Reviews</h1>
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading reviews…</p>}>
          <Content />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content() {
  const user = await requireUser("/dashboard/reviews");
  const mine = await getMyApplication(user.id);
  if (!mine || !["approved", "suspended"].includes(mine.shop.status)) redirect("/dashboard");
  const rows = await getShopReviews(mine.shop.id);
  const visible = rows.filter((r) => r.status === "visible");
  const avg = visible.length ? visible.reduce((t, r) => t + r.rating, 0) / visible.length : 0;
  return (
    <>
      <p className="mt-2 text-ink/65">
        {visible.length
          ? `${avg.toFixed(1)} out of 5 from ${visible.length} ${visible.length === 1 ? "review" : "reviews"}. `
          : ""}
        Buyers can review a piece once it&rsquo;s delivered. You can reply once to each review; replies are public.
      </p>
      <div className="mt-8">
        <ReviewCards rows={rows} mode="artist" />
      </div>
    </>
  );
}
