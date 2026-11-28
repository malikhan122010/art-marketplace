import { TransitionLink } from "@/components/motion/TransitionLink";
import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import { InView, Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import type { Artwork, ArtistStory } from "@/lib/types";

/*
  5 · ARTIST STORIES
  One large story plus two smaller ones. People buy art partly for the
  person behind it, so the artist's own words lead.
*/

type Story = ArtistStory & { artwork: Artwork };

function Monogram({ name }: { name: string }) {
  const initials = name
    .replace(/^Ustad\s+/i, "")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink font-display text-base text-paper">
      {initials}
    </span>
  );
}

export function ArtistStories({ stories }: { stories: Story[] }) {
  const [lead, ...rest] = stories;
  const firstName = lead.name.replace(/^Ustad\s+/i, "").split(" ")[0];

  return (
    <>
      <InView as="article" className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <TransitionLink
            href={`/artwork/${lead.artwork.slug}`}
            transition={{ label: lead.artwork.title, variant: "artwork" }}
            className="rv-left group block" aria-label={lead.artwork.title}>
            <ArtworkFrame image={lead.artwork.image} mat={lead.artwork.mat} stageRatio={1} interactive sizes="(min-width: 1024px) 42vw, 92vw" />
          </TransitionLink>
          <div>
            <p className="rv text-eyebrow text-ink/60" style={{ "--d": "120ms" } as React.CSSProperties}>
              {lead.discipline} · {lead.city}
            </p>
            <blockquote className="rv mt-6" style={{ "--d": "200ms" } as React.CSSProperties}>
              <p className="text-display-md font-normal text-balance italic">&ldquo;{lead.quote}&rdquo;</p>
            </blockquote>
            <div className="rv mt-8 flex items-center gap-4" style={{ "--d": "340ms" } as React.CSSProperties}>
              <Monogram name={lead.name} />
              <div>
                <p className="font-semibold">{lead.name}</p>
                <p className="text-sm text-ink/60">{lead.yearsPractising} years at the craft</p>
              </div>
            </div>
            <p className="rv mt-8 max-w-lg text-[1.0625rem] leading-relaxed text-ink/75" style={{ "--d": "420ms" } as React.CSSProperties}>
              {lead.story}
            </p>
            <div className="rv-fade mt-8" style={{ "--d": "520ms" } as React.CSSProperties}>
              <Button href={`/artists/${lead.slug}`} variant="ghost">
                Read {firstName}&rsquo;s story <span className="nudge">→</span>
              </Button>
            </div>
          </div>
      </InView>

      <div className="mt-16 grid gap-5 lg:mt-24 lg:grid-cols-2">
        {rest.map((s, i) => (
          <Reveal key={s.slug} delay={i * 0.08}>
            <TransitionLink
              href={`/artists/${s.slug}`}
              className="group grid h-full grid-cols-[0.8fr_1.2fr] items-center gap-6 rounded-[2px] bg-paper/90 p-5 md:bg-paper/75 md:backdrop-blur-sm transition-colors duration-500 hover:bg-paper sm:gap-8 sm:p-6"
            >
              <ArtworkFrame image={s.artwork.image} mat={s.artwork.mat} stageRatio={4 / 5} interactive sizes="(min-width: 1024px) 18vw, 36vw" />
              <div>
                <p className="text-eyebrow text-ink/60">{s.discipline}</p>
                <p className="mt-4 font-display text-xl leading-snug italic sm:text-[1.375rem]">&ldquo;{s.quote}&rdquo;</p>
                <div className="mt-6 flex items-center gap-3">
                  <Monogram name={s.name} />
                  <div className="text-sm">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-ink/60">{s.city}</p>
                  </div>
                </div>
              </div>
            </TransitionLink>
          </Reveal>
        ))}
      </div>
    </>
  );
}
