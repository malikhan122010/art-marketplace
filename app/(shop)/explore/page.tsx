import type { Metadata } from "next";
import { Suspense } from "react";
import { ArtworkCard } from "@/components/artwork/ArtworkCard";
import { BrowseGrid } from "@/components/browse/BrowseGrid";
import { InView } from "@/components/motion/Reveal";
import { Words } from "@/components/motion/Words";
import { Container } from "@/components/ui/Container";
import { getBrowseItems, getBrowseOptions } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Explore",
  description: "Search and browse original art and handmade work from verified artists across Pakistan.",
};

/*
  EXPLORE — the whole gallery, with search, filters and sorting (BLUEPRINT §4b).
  The filters live in the web address, which is only known in the browser,
  so the interactive grid sits in a Suspense boundary; until it's ready the
  page shows every work in the default order (no blank gap).
*/
export default async function ExplorePage() {
  const [items, options] = await Promise.all([getBrowseItems(), getBrowseOptions()]);

  return (
    <>
      <InView as="section" threshold={0} className="wash-multan-tile texture-grain">
        <Container className="py-16 lg:py-24">
          <p className="rv text-eyebrow text-ink/60">{items.length} works · {options.artists.length} artists</p>
          <h1 aria-label="Explore the gallery" className="rv-words text-display-2xl mt-6" style={{ "--d": "100ms" } as React.CSSProperties}>
            <Words text="Explore the gallery" />
          </h1>
          <p className="rv text-lead mt-6 max-w-2xl text-ink/75" style={{ "--d": "450ms" } as React.CSSProperties}>
            Every original, print and handmade piece on our walls. Search, filter by what matters to you, and take your time.
          </p>
        </Container>
      </InView>

      <section className="pt-10 pb-24 lg:pt-14 lg:pb-32">
        <Container>
          <Suspense
            fallback={
              <div className="mt-24 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
                {items.map((a) => (
                  <ArtworkCard key={a.id} artwork={a} />
                ))}
              </div>
            }
          >
            <BrowseGrid items={items} options={options} withSearch />
          </Suspense>
        </Container>
      </section>
    </>
  );
}
