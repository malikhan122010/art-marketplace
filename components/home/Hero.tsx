import Link from "next/link";
import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import type { Artwork } from "@/lib/types";

/*
  1 · HERO
  Static for Stage 2. In Stage 3 the brush → splash → reveal opening plays
  on top of this layout, then hands over to exactly this composition.

  The "gallery wall" on the right hangs three works without overlapping
  them, so every piece is seen in full.
*/
export function Hero({ main, side }: { main: Artwork; side: [Artwork, Artwork] }) {
  return (
    <section className="wash-hunza-dawn texture-grain -mt-18 overflow-hidden pt-18">
      <Container className="grid items-center gap-14 pt-10 pb-20 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pt-16 lg:pb-28 xl:gap-24">
        <div className="max-w-2xl">
          <p className="text-eyebrow text-ink/60">Original art · Handmade in Pakistan</p>
          <h1 className="text-display-2xl mt-6 text-balance">
            Art with a story, <em className="font-normal italic">made by hand.</em>
          </h1>
          <p className="text-lead mt-8 max-w-xl text-ink/75">
            Paintings, sketches, carvings, sculpture and handmade work from verified artists across Pakistan, sold
            directly by the people who made them.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Button href="/explore" size="lg">
              Explore the gallery
            </Button>
            <Button href="/custom" variant="outline" size="lg">
              Commission an artist
            </Button>
          </div>
          <ul className="mt-12 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink/60">
            <li>✓ Every artist verified</li>
            <li>✓ Cash on Delivery</li>
            <li>✓ Delivered nationwide</li>
          </ul>
        </div>

        {/* Gallery wall */}
        <div className="grid grid-cols-[1.6fr_1fr] gap-4 sm:gap-5">
          <Link href={`/artwork/${main.slug}`} className="group block" aria-label={`${main.title} by ${main.artist.name}`}>
            <ArtworkFrame image={main.image} mat={main.mat} eager interactive sizes="(min-width: 1024px) 32vw, 60vw" />
          </Link>
          <div className="grid gap-4 sm:gap-5">
            {side.map((a) => (
              <Link
                key={a.id}
                href={`/artwork/${a.slug}`}
                className="group block"
                aria-label={`${a.title} by ${a.artist.name}`}
              >
                <ArtworkFrame image={a.image} mat={a.mat} stageRatio={1} eager interactive sizes="(min-width: 1024px) 20vw, 38vw" />
              </Link>
            ))}
          </div>
          <p className="col-span-2 text-sm text-ink/60">
            <span className="font-display text-base text-ink italic">{main.title}</span> by {main.artist.name},{" "}
            {main.artist.city}
          </p>
        </div>
      </Container>
    </section>
  );
}
