import { ArtworkRow } from "@/components/artwork/ArtworkRow";
import { ArtistStories } from "@/components/home/ArtistStories";
import { CategoryTiles } from "@/components/home/CategoryTiles";
import { ClosingInvite } from "@/components/home/ClosingInvite";
import { CustomArtwork } from "@/components/home/CustomArtwork";
import { Hero } from "@/components/home/Hero";
import { OpeningSequence } from "@/components/home/OpeningSequence";
import { PaintDrops } from "@/components/motion/PaintDrops";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { SectionIntro } from "@/components/ui/SectionIntro";
import {
  getArtistStories,
  getArtworkBySlug,
  getCategories,
  getFeaturedArtworks,
  getRecentArtworks,
  getTrendingArtworks,
} from "@/lib/data/artworks";

/*
  HOMEPAGE — eight sections (BLUEPRINT §4).
  Colour rhythm: colourful and calm sections alternate, and each colourful
  section uses a different pigment combination.

    1 Hero ............ Hunza Dawn wash (colour)
    2 Featured ........ paper (calm)
    3 Categories ...... Multan Tile wash (colour)
    4 Trending ........ paper (calm)
    5 Artist stories .. Henna & Clay wash (colour)
    6 Custom artwork .. paper-deep (calm, with a Pista panel)
    7 Recently added .. paper (calm)
    8 Closing ......... Truck-art Night wash (colour)
*/

export default async function HomePage() {
  const [featured, trending, recent, categories, stories, dawn, chai, resin, standee] = await Promise.all([
    getFeaturedArtworks(),
    getTrendingArtworks(),
    getRecentArtworks(3),
    getCategories(),
    getArtistStories(),
    getArtworkBySlug("dawn-over-hunza"),
    getArtworkBySlug("still-life-with-chai"),
    getArtworkBySlug("shoreline-resin-tray"),
    getArtworkBySlug("sky-courier-standee"),
  ]);

  return (
    <>
      <OpeningSequence />
      <Hero main={dawn!} side={[chai!, resin!]} />

      <section className="py-24 lg:py-36">
        <Container>
          <SectionIntro
            eyebrow="Featured masterpieces"
            title="Chosen by our curators this month"
            action={{ label: "View all featured", href: "/explore?collection=featured" }}
          />
          <ArtworkRow artworks={featured} />
        </Container>
      </section>

      <section className="wash-multan-tile texture-grain py-24 lg:py-36">
        <PaintDrops
          drops={[
            { at: { top: "6%", right: "4%" }, size: 120, color: "#24306a", seed: 31, speed: 40, opacity: 0.18 },
            { at: { top: "42%", left: "-2%" }, size: 90, color: "#1e8c8a", seed: 37, speed: -30, opacity: 0.25 },
            { at: { bottom: "5%", right: "12%" }, size: 60, color: "#d4607a", seed: 41, speed: 50, opacity: 0.3 },
          ]}
        />
        <Container>
          <SectionIntro eyebrow="Explore categories" title="Step into the studios">
            Every kind of art has its own room here, each with its own light and mood.
          </SectionIntro>
          <CategoryTiles categories={categories} />
        </Container>
      </section>

      <section className="py-24 lg:py-36">
        <Container>
          <SectionIntro
            eyebrow="Trending"
            title="What collectors are loving this week"
            action={{ label: "See what's trending", href: "/explore?sort=trending" }}
          />
          <ArtworkRow
            artworks={trending}
            renderAbove={(_, i) => (
              <p className="rv-left mb-4 font-display text-[1.75rem] leading-none text-ink/25">{String(i + 1).padStart(2, "0")}</p>
            )}
          />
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

      <CustomArtwork example={standee!} />

      <section className="py-24 lg:py-36">
        <Container>
          <SectionIntro
            eyebrow="Recently added"
            title="Fresh from the studio"
            action={{ label: "Explore everything", href: "/explore?sort=newest" }}
          />
          <ArtworkRow
            artworks={recent}
            renderAbove={() => (
              <div className="rv-pop mb-4 origin-left" style={{ "--d": "520ms" } as React.CSSProperties}>
                <Badge tone="accent">Just listed</Badge>
              </div>
            )}
          />
        </Container>
      </section>

      <ClosingInvite />
    </>
  );
}
