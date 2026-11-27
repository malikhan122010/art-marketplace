import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Parallax } from "@/components/motion/Parallax";
import { HeroStroke } from "./HeroStroke";
import type { Artwork } from "@/lib/types";

/*
  1 · HERO
  The brush → splash → reveal opening (OpeningSequence) plays on top of this
  layout, then the pieces marked data-hero-item / data-hero-art arrive in order.

  The "gallery wall" on the right hangs three works without overlapping
  them, so every piece is seen in full.
*/
export function Hero({ main, side }: { main: Artwork; side: [Artwork, Artwork] }) {
  return (
    <section data-hero className="wash-hunza-dawn texture-grain -mt-18 overflow-hidden pt-18">
      <Container className="grid items-center gap-14 pt-10 pb-20 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pt-16 lg:pb-28 xl:gap-24">
        <div className="max-w-2xl">
          <p data-hero-item className="text-eyebrow text-ink/60">Original art · Handmade in Pakistan</p>
          <h1 data-hero-item className="text-display-2xl mt-6 text-balance">
            Art with a story,{" "}
            <em className="font-normal italic">
              made by{" "}
              {/* one word wrapped, so the headline's line breaks stay exactly as before */}
              <span className="relative inline-block">
                hand.
                <HeroStroke />
              </span>
            </em>
          </h1>
          <p data-hero-item className="text-lead mt-8 max-w-xl text-ink/75">
            Paintings, sketches, carvings, sculpture and handmade work from verified artists across Pakistan, sold
            directly by the people who made them.
          </p>
          <div data-hero-item className="mt-10 flex flex-wrap items-center gap-4">
            <Button href="/explore" size="lg">
              Explore the gallery
            </Button>
            <Button href="/custom" variant="outline" size="lg">
              Commission an artist
            </Button>
          </div>
          <ul data-hero-item className="mt-12 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink/60">
            <li>✓ Every artist verified</li>
            <li>✓ Cash on Delivery</li>
            <li>✓ Delivered nationwide</li>
          </ul>
        </div>

        {/* Gallery wall — drifts a touch slower than the page as you scroll */}
        <Parallax speed={-8}>
        <div className="grid grid-cols-[1.6fr_1fr] gap-4 sm:gap-5">
          <TransitionLink data-hero-art href={`/artwork/${main.slug}`} transition={{ label: main.title, variant: "artwork" }} className="group block" aria-label={`${main.title} by ${main.artist.name}`}>
            <ArtworkFrame image={main.image} mat={main.mat} eager interactive sizes="(min-width: 1024px) 32vw, 60vw" />
          </TransitionLink>
          <div className="grid gap-4 sm:gap-5">
            {side.map((a) => (
              <TransitionLink
                data-hero-art
                key={a.id}
                href={`/artwork/${a.slug}`}
                transition={{ label: a.title, variant: "artwork" }}
                className="group block"
                aria-label={`${a.title} by ${a.artist.name}`}
              >
                <ArtworkFrame image={a.image} mat={a.mat} stageRatio={1} eager interactive sizes="(min-width: 1024px) 20vw, 38vw" />
              </TransitionLink>
            ))}
          </div>
          <p data-hero-art className="col-span-2 text-sm text-ink/60">
            <span className="font-display text-base text-ink italic">{main.title}</span> by {main.artist.name},{" "}
            {main.artist.city}
          </p>
        </div>
        </Parallax>
      </Container>
    </section>
  );
}
