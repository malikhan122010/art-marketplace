import { InView } from "@/components/motion/Reveal";
import { Words } from "@/components/motion/Words";
import { Container } from "@/components/ui/Container";
import { studioTexture } from "@/lib/studios";
import type { Artwork, Category } from "@/lib/types";
import { cn } from "@/lib/cn";
import { StudioPreview } from "./StudioPreview";
import { StudioSignature } from "./StudioSignature";

/*
  The opening of a studio page: the studio's name rising word by word, its
  welcome text, and its cover piece presented the studio's way (hung on a
  wall, or on a plinth for Sculpture), over the studio's own surface and
  signature effect.
*/
export function StudioHero({ category, count }: { category: Category & { cover: Artwork }; count: number }) {
  const D = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

  return (
    <InView as="section" threshold={0} className={cn("overflow-hidden bg-studio-bg", studioTexture[category.studio])}>
      <StudioSignature studio={category.studio} />
      <Container className="grid items-center gap-14 py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-28">
        <div className="max-w-2xl">
          <p className="rv text-eyebrow text-studio-muted">
            The studio · {count} {count === 1 ? "work" : "works"}
          </p>
          <h1 aria-label={category.name} className="rv-words text-display-2xl mt-6 text-balance" style={D(120)}>
            <Words text={category.name} />
          </h1>
          <span className="rv-grow-x mt-8 block h-[3px] w-16 bg-studio-accent" style={D(520)} />
          <p className="rv mt-8 font-display text-[1.625rem] leading-snug italic" style={D(600)}>
            {category.headline}
          </p>
          <p className="rv text-lead mt-5 max-w-xl text-studio-muted" style={D(720)}>
            {category.intro}
          </p>
        </div>
        <div className="rv mx-auto w-full max-w-md lg:max-w-none" style={D(380)}>
          <StudioPreview
            studio={category.studio}
            artwork={category.cover}
            stageRatio={4 / 5}
            sizes="(min-width: 1024px) 40vw, 90vw"
          />
          <p className="mt-4 text-sm text-studio-muted">
            <span className="font-display text-base text-studio-ink italic">{category.cover.title}</span> by{" "}
            {category.cover.artist.name}, {category.cover.artist.city}
          </p>
        </div>
      </Container>
    </InView>
  );
}
