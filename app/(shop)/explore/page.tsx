import type { Metadata } from "next";
import { Suspense } from "react";
import { BrowseGrid } from "@/components/browse/BrowseGrid";
import { ExploreSwitch } from "@/components/browse/ExploreSwitch";
import { Container } from "@/components/ui/Container";
import { WallView } from "@/components/wall-lab/WallView";
import { getBrowseItems, getBrowseOptions } from "@/lib/data/artworks";
import { getWallPieces } from "@/lib/data/wall";

export const metadata: Metadata = {
  title: "Explore",
  description: "Browse original art and handmade work from verified artists across Pakistan, shown on a wall at its real size.",
};

/*
  EXPLORE (D71) — the whole gallery in the "See it on your wall" room, with
  the category tabs on top. Searches and filtered links (?q=, ?sort=, …)
  still get the results list with search, filters and sorting (BLUEPRINT
  §4b); ExploreSwitch picks which one from the web address.
*/
export default async function ExplorePage() {
  const [pieces, items, options] = await Promise.all([getWallPieces(), getBrowseItems(), getBrowseOptions()]);

  const room = <WallView pieces={pieces} heading="Explore the gallery" />;
  const list = (
    <section className="pt-14 pb-24 lg:pt-20 lg:pb-32">
      <Container>
        <h1 className="text-display-lg mb-8 lg:mb-10">Search the gallery</h1>
        <BrowseGrid items={items} options={options} withSearch />
      </Container>
    </section>
  );

  // the web address is only known in the browser: until then, show the room
  return (
    <Suspense fallback={room}>
      <ExploreSwitch room={room} list={list} />
    </Suspense>
  );
}
