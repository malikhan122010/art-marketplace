import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MyArtworksList } from "@/components/dashboard/MyArtworksList";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyApplication } from "@/lib/data/artist-application";
import { getCategories } from "@/lib/data/artworks";
import { getMyArtworks } from "@/lib/data/my-artworks";

export const metadata: Metadata = {
  title: "Your artworks",
  robots: { index: false },
};

/* YOUR ARTWORKS (Stage 8c): every listing with its status, plus "Add artwork". */
export default function MyArtworksPage({
  searchParams,
}: PageProps<"/dashboard/artworks">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-4xl">
        <TransitionLink
          href="/dashboard"
          className="text-sm font-semibold text-ink/60 hover:text-ink"
        >
          ← Dashboard
        </TransitionLink>
        <Suspense
          fallback={<p className="mt-6 text-ink/60">Loading your artworks…</p>}
        >
          <Content searchParams={searchParams} />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard/artworks">["searchParams"];
}) {
  const user = await requireUser("/dashboard/artworks");
  const [mine, items, categories, { saved }] = await Promise.all([
    getMyApplication(user.id),
    getMyArtworks(user.id),
    getCategories(),
    searchParams,
  ]);
  if (!mine || mine.shop.status !== "approved") redirect("/dashboard");
  const worldNames = Object.fromEntries(
    categories.map((c) => [c.slug, c.name]),
  );

  return (
    <>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-display-lg">Your artworks</h1>
          <p className="mt-2 text-ink/65">
            Each piece is checked by our team before it goes live.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button href="/dashboard/boosts" variant="outline">
            Boost a piece
          </Button>
          <Button href="/dashboard/artworks/new" variant="accent">
            Add artwork
          </Button>
        </div>
      </div>

      {saved && (
        <p
          role="status"
          className="mt-6 rounded-[0.5rem] bg-pista/25 px-4 py-3 text-sm"
        >
          {saved === "submitted"
            ? "Saved. If it needs review, it's now in our queue and you'll see the result here."
            : "Draft saved. Only you can see it."}
        </p>
      )}

      <div className="mt-8">
        {items.length ? (
          <MyArtworksList items={items} worldNames={worldNames} />
        ) : (
          <div className="rounded-[0.75rem] bg-paper p-8 text-center ring-1 ring-ink/8">
            <p className="font-display text-2xl">Nothing on the wall yet</p>
            <p className="mt-2 text-ink/65">
              Add your first piece: a few good photos, the size, the price, and
              a short story.
            </p>
            <div className="mt-6">
              <Button href="/dashboard/artworks/new" variant="accent">
                Add your first artwork
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
