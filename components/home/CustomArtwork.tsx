import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import { InView, Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Words } from "@/components/motion/Words";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import type { Artwork } from "@/lib/types";

/*
  6 · CUSTOM ARTWORK
  Explains commissions in three steps. Deposit percentage and cancellation
  rules are still to be decided (D9), so the copy stays general for now.
*/

const steps = [
  ["Share your idea", "Describe what you'd love: a portrait, a carved name plate, your favourite character. Add reference photos and your budget."],
  ["Agree on the details", "The artist replies with a price, timeline and terms. A deposit secures their time, and everything is written down upfront."],
  ["Made for you", "Follow progress updates as it's created, then receive your one-of-a-kind piece at your door."],
];

export function CustomArtwork({ example }: { example: Artwork }) {
  return (
    <section className="bg-paper-deep py-24 lg:py-36">
      <Container className="grid items-center gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
        <InView>
          <p className="rv text-eyebrow text-ink/60">Custom artwork</p>
          <h2
            aria-label="Commission a piece made only for you"
            className="rv-words text-display-lg mt-5 text-balance"
            style={{ "--d": "90ms" } as React.CSSProperties}
          >
            <Words text="Commission a piece made only for you" />
          </h2>
          <p className="rv text-lead mt-6 max-w-xl text-ink/70" style={{ "--d": "180ms" } as React.CSSProperties}>
            Many of our artists take commissions, from portraits and calligraphy to carved gifts and character
            standees.
          </p>
          {/* Steps appear one by one; each number pops in just before its text */}
          <Stagger className="mt-12 space-y-8" gap={0.2}>
            {steps.map(([title, text], i) => (
              <StaggerItem key={title} className="flex gap-6">
                <span className="rv-pop font-display text-4xl leading-none text-henna/70">{i + 1}</span>
                <div className="border-t border-ink/10 pt-3">
                  <p className="font-display text-xl">{title}</p>
                  <p className="mt-1.5 max-w-md text-[0.9375rem] leading-relaxed text-ink/65">{text}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
          <div className="mt-12 flex flex-wrap gap-4">
            <Button href="/custom" size="lg">
              Start a commission
            </Button>
            <Button href="/artists?custom=open" variant="outline" size="lg">
              Artists taking commissions
            </Button>
          </div>
        </InView>

        <Reveal>
          <div className="wash-pista-garden texture-grain rounded-[2px] p-6 sm:p-10">
            <ArtworkFrame image={example.image} mat={example.mat} stageRatio={4 / 5} sizes="(min-width: 1024px) 38vw, 90vw" />
            <p className="mt-5 text-sm text-ink/65">
              Commissioned: <span className="font-display text-base text-ink italic">{example.title}</span> by{" "}
              {example.artist.name}, {example.artist.city}
            </p>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
