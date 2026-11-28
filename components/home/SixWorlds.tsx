import { Fragment } from "react";
import { ArrowRight } from "lucide-react";
import { InView } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { StudioPreview } from "@/components/studio/StudioPreview";
import { StudioSignature } from "@/components/studio/StudioSignature";
import { SectionIntro } from "@/components/ui/SectionIntro";
import { Container } from "@/components/ui/Container";
import { studioTexture } from "@/lib/studios";
import type { Artwork, Category } from "@/lib/types";
import { cn } from "@/lib/cn";

/*
  3 · SIX CREATIVE WORLDS (BLUEPRINT §4a, D22)
  A short chapter opening with an index, then one full-width editorial
  section per category, each in its own studio theme. As a section scrolls
  in, its studio signature plays once and the artwork settles onto its mat.
  "Explore …" goes straight to that category's shop with its transition.
*/

type World = Category & { cover: Artwork; count: number };

const D = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export function SixWorlds({ categories }: { categories: World[] }) {
  const total = String(categories.length).padStart(2, "0");

  return (
    <div>
      {/* Chapter opening (calm) */}
      <section className="bg-paper-deep texture-grain pt-24 pb-16 lg:pt-36 lg:pb-20">
        <Container>
          <SectionIntro
            eyebrow="Explore categories"
            title="Six creative worlds"
          >
            From canvas and graphite to painted trucks and hand-stitched
            mirrors: each art form has its own room, its own light, and its own
            story.
          </SectionIntro>
          <InView
            as="nav"
            aria-label="The six worlds"
            className="rv-fade -mt-4 lg:-mt-8"
            style={D(300)}
          >
            <ol className="flex flex-wrap gap-x-2 gap-y-3">
              {categories.map((c, i) => (
                <li key={c.slug}>
                  <a
                    href={`#world-${c.slug}`}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/15 px-4 text-sm font-semibold transition-colors duration-300 hover:border-ink/60"
                  >
                    <span className="font-display text-ink/60 tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {c.name}
                  </a>
                </li>
              ))}
            </ol>
          </InView>
        </Container>
      </section>

      {categories.map((c, i) => {
        const flip = i % 2 === 1;
        return (
          <Fragment key={c.slug}>
            {/* Divider between two worlds: a thin warm-grey line across most of
              the content width, with a little calm space above and below. */}
            {i > 0 && (
              <div aria-hidden className="bg-paper py-4 sm:py-5">
                <Container>
                  <div className="mx-auto h-px w-[92%] bg-[#bfb3a2]" />
                </Container>
              </div>
            )}
            <InView
              as="section"
              threshold={0.2}
              id={`world-${c.slug}`}
              aria-labelledby={`world-${c.slug}-title`}
              data-studio={c.studio}
              className={cn(
                "relative isolate flex scroll-mt-16 items-center overflow-hidden bg-studio-bg text-studio-ink lg:min-h-[80vh]",
                studioTexture[c.studio],
              )}
            >
              <StudioSignature studio={c.studio} />
              <Container className="grid w-full items-center gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-20 lg:py-20">
                {/* Artwork: shown whole on its mat (or a plinth for Sculpture). First on phones. */}
                <figure
                  className={cn(
                    "mx-auto w-full max-w-md lg:max-w-none",
                    flip && "lg:order-last",
                  )}
                >
                  <div
                    className="rv-art"
                    style={{ "--i": 0 } as React.CSSProperties}
                  >
                    <StudioPreview
                      studio={c.studio}
                      artwork={c.cover}
                      stageRatio={5 / 4}
                      sizes="(min-width: 1024px) 42vw, 90vw"
                    />
                  </div>
                  <figcaption
                    className="rv mt-4 text-sm text-studio-muted"
                    style={D(700)}
                  >
                    <span className="font-display text-base text-studio-ink italic">
                      {c.cover.title}
                    </span>{" "}
                    by {c.cover.artist.name}, {c.cover.artist.city}
                  </figcaption>
                </figure>

                <div className="max-w-xl">
                  <p className="rv text-eyebrow text-studio-muted tabular-nums">
                    {String(i + 1).padStart(2, "0")} / {total} · {c.count}{" "}
                    {c.count === 1 ? "work" : "works"}
                  </p>
                  <h3
                    id={`world-${c.slug}-title`}
                    className="rv text-display-xl mt-5 text-balance"
                    style={D(120)}
                  >
                    {c.name}
                  </h3>
                  <span
                    className="rv-grow-x mt-7 block h-[3px] w-16 bg-studio-accent"
                    style={D(420)}
                  />
                  <p
                    className="rv text-lead mt-7 text-studio-muted"
                    style={D(300)}
                  >
                    {c.story}
                  </p>
                  <div className="rv mt-8" style={D(420)}>
                    <p className="text-eyebrow text-studio-muted">
                      You&rsquo;ll find
                    </p>
                    <ul className="mt-3 grid gap-2">
                      {c.highlights.map((h) => (
                        <li
                          key={h}
                          className="flex items-center gap-3 text-[1.0625rem] font-semibold"
                        >
                          <span
                            aria-hidden
                            className="size-1.5 shrink-0 rounded-full bg-studio-accent"
                          />
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rv mt-10" style={D(540)}>
                    <TransitionLink
                      href={`/category/${c.slug}`}
                      transition={{ label: c.name, variant: c.studio }}
                      className="inline-flex h-12 items-center gap-2.5 rounded-full bg-studio-ink px-7 text-[0.9375rem] font-semibold text-studio-bg transition-[background-color,color] duration-300 hover:bg-studio-accent hover:text-white"
                    >
                      Explore {c.name}
                      <ArrowRight aria-hidden size={18} className="nudge" />
                    </TransitionLink>
                  </div>
                </div>
              </Container>
            </InView>
          </Fragment>
        );
      })}
    </div>
  );
}
