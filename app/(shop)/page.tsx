import { ArtworkRow } from "@/components/artwork/ArtworkRow";
import { ArtistStories } from "@/components/home/ArtistStories";
import { CategoryTiles } from "@/components/home/CategoryTiles";
import { ClosingInvite } from "@/components/home/ClosingInvite";
import { CustomArtwork } from "@/components/home/CustomArtwork";
import { Hero } from "@/components/home/Hero";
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
              <p className="mb-4 font-display text-[1.75rem] leading-none text-ink/25">{String(i + 1).padStart(2, "0")}</p>
            )}
          />
        </Container>
      </section>

      <section className="wash-henna-clay texture-grain py-24 lg:py-36">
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
              <div className="mb-4">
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
