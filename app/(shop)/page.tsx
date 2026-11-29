import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/lib/site";
import { ArtistStories } from "@/components/home/ArtistStories";
import { ClosingInvite } from "@/components/home/ClosingInvite";
import { WhatWeDo } from "@/components/home/WhatWeDo";
import { HeroRing, type RingWorld } from "@/components/home/HeroRing";
import { SwipeRow } from "@/components/artwork/SwipeRow";
import { OpeningSequence } from "@/components/home/OpeningSequence";
import { PaintDrops } from "@/components/motion/PaintDrops";
import { Container } from "@/components/ui/Container";
import { SectionIntro } from "@/components/ui/SectionIntro";
import {
  getArtistStories,
  getArtworks,
  getCategories,
  getFeaturedArtworks,
  getRecentArtworks,
  getTrendingArtworks,
} from "@/lib/data/artworks";

/*
  HOMEPAGE — eight sections (BLUEPRINT §4, §4a).
  Colour rhythm: colourful and calm sections alternate, and each colourful
  section uses a different pigment combination.

    1 Hero ............ Hunza Dawn wash (colour)
    2 Featured ........ paper (calm)
    4 Trending ........ paper (calm)
    5 Artist stories .. Henna & Clay wash (colour)
    6 What we do ...... paper-deep (calm, numbered steps)
    7 Recently added .. paper (calm)
    8 Closing ......... Truck-art Night wash (colour)
*/

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [featured, trending, recent, categories, stories, all] = await Promise.all([
    getFeaturedArtworks(),
    getTrendingArtworks(),
    getRecentArtworks(9),
    getCategories(),
    getArtistStories(),
    getArtworks(),
  ]);

  // hero ring: the six types of art, each with up to three of its pieces (cover first)
  const ring: RingWorld[] = categories.map((c) => ({
    slug: c.slug,
    name: c.name,
    studio: c.studio,
    count: c.count,
    pieces: [c.cover, ...all.filter((a) => a.category === c.slug && a.id !== c.cover.id)]
      .slice(0, 3)
      .map((a) => ({ mat: a.mat, image: a.image })),
  }));

  // Featured: the curators' picks first, then more to swipe through (D64)
  const featuredMore = [...featured, ...trending, ...all].filter((a, i, list) => list.findIndex((b) => b.id === a.id) === i).slice(0, 9);

  // Trending: the ranked pieces first, then more to swipe through (D63)
  const trendingMore = [...trending, ...featured, ...all].filter((a, i, list) => list.findIndex((b) => b.id === a.id) === i).slice(0, 9);

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: site.name, url: site.url, description: site.description, inLanguage: "en-PK" },
      { "@type": "Organization", name: site.name, url: site.url, email: site.contact.email, areaServed: "PK" },
    ],
  };

  return (
    <>
      <JsonLd data={ld} />
      <OpeningSequence />
      <HeroRing worlds={ring} />

      {/* Featured, Trending and Recently added, one under another (owner request, D58) */}
      <section className="pt-24 lg:pt-32 pb-0">
        <Container>
          <SectionIntro
            eyebrow="Featured masterpieces"
            title="Chosen by our curators this month"
            action={{ label: "View all featured", href: "/explore?collection=featured" }}
          />
          <SwipeRow label="Featured pieces" artworks={featuredMore} />
        </Container>
      </section>

      <section className="pt-14 lg:pt-20 pb-0">
        <Container>
          <SectionIntro
            eyebrow="Trending"
            title="What collectors are loving this week"
            action={{ label: "See what's trending", href: "/explore?sort=trending" }}
          />
          <SwipeRow
            label="Trending pieces"
            artworks={trendingMore}
            numbered
          />
        </Container>
      </section>

      <section className="pt-14 lg:pt-20 pb-24 lg:pb-32">
        <Container>
          <SectionIntro
            eyebrow="Recently added"
            title="Fresh from the studio"
            action={{ label: "Explore everything", href: "/explore?sort=newest" }}
          />
          <SwipeRow label="Recently added pieces" artworks={recent} badge="Just listed" />
        </Container>
      </section>

      <section className="wash-henna-clay texture-grain py-24 lg:py-36">
        <PaintDrops
          drops={[
            { at: { top: "4%", left: "45%" }, size: 70, color: "#b8612f", seed: 43, speed: 45, opacity: 0.25 },
            { at: { bottom: "8%", left: "2%" }, size: 110, color: "#a3302a", seed: 47, speed: -35, opacity: 0.15 },
          ]}
        />
        <Container>
          <SectionIntro
            eyebrow="Artist stories"
            title="The hands behind the work"
            action={{ label: "Meet all artists", href: "/artists" }}
          />
          <ArtistStories stories={stories} />
        </Container>
      </section>

      <WhatWeDo />

      <ClosingInvite />
    </>
  );
}
