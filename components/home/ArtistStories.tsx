import { TransitionLink } from "@/components/motion/TransitionLink";
import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/cn";
import type { Artwork, ArtistStory } from "@/lib/types";

/*
  5 · ARTIST STORIES
  Every story as the same compact card: the artist's piece, their own
  words, name and years at the craft. Each opens the artist's page.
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
  // every story is the same compact card (owner request, D64)
  return (
    <div className={cn("grid gap-5", stories.length >= 3 ? "md:grid-cols-2 xl:grid-cols-3" : "lg:grid-cols-2")}>
      {stories.map((s, i) => (
        <Reveal key={s.slug} delay={i * 0.08}>
          <TransitionLink
            href={`/artists/${s.slug}`}
            className="group grid h-full grid-cols-[0.8fr_1.2fr] items-center gap-6 rounded-[2px] bg-paper/90 p-5 transition-colors duration-500 hover:bg-paper sm:gap-8 sm:p-6 md:bg-paper/75 md:backdrop-blur-sm"
          >
            <ArtworkFrame image={s.artwork.image} mat={s.artwork.mat} stageRatio={4 / 5} interactive sizes="(min-width: 1280px) 12vw, (min-width: 768px) 18vw, 36vw" />
            <div>
              <p className="text-eyebrow text-ink/60">
                {s.discipline} · {s.city}
              </p>
              <p className="mt-4 font-display text-xl leading-snug italic sm:text-[1.375rem]">&ldquo;{s.quote}&rdquo;</p>
              <div className="mt-6 flex items-center gap-3">
                <Monogram name={s.name} />
                <div className="text-sm">
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-ink/60">{s.yearsPractising} years at the craft</p>
                </div>
              </div>
            </div>
          </TransitionLink>
        </Reveal>
      ))}
    </div>
  );
}
