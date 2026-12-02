import { TransitionLink } from "@/components/motion/TransitionLink";
import type { Artwork } from "@/lib/types";
import { ArtworkFrame } from "./ArtworkFrame";
import { PriceTag } from "./PriceTag";
import { HoverTilt } from "@/components/motion/HoverTilt";
import { cn } from "@/lib/cn";
import { PromotedTag } from "./PromotedTag";

/*
  ArtworkCard — artwork on its mat, with a "museum label" underneath.
  No text or buttons ever sit on top of the art.
*/
export function ArtworkCard({
  artwork,
  eager = false,
  stageRatio,
  className,
}: {
  artwork: Artwork;
  eager?: boolean;
  stageRatio?: number;
  className?: string;
}) {
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <HoverTilt>
        <ArtworkFrame image={artwork.image} mat={artwork.mat} eager={eager} stageRatio={stageRatio} interactive />
      </HoverTilt>

      <div className="card-label rv-fade flex items-start justify-between gap-6 pt-5" style={{ "--d": "320ms" } as React.CSSProperties}>
        <div className="min-w-0">
          <h3 className="font-display text-[1.375rem] leading-tight tracking-[-0.01em]">
            {/* The link covers the whole card (via the ::after) so the entire artwork is clickable */}
            <TransitionLink
              href={`/artwork/${artwork.slug}`}
              transition={{ label: artwork.title, variant: "artwork" }}
              className="after:absolute after:inset-0 focus-visible:outline-none">
              <span className="title-line">{artwork.title}</span>
            </TransitionLink>
          </h3>
          {artwork.promoted && <PromotedTag className="mt-1.5" />}
          <p className="mt-1.5 text-[0.9375rem] text-current/70">
            {artwork.artist.name}
            <span className="text-current/90"> · {artwork.artist.city}</span>
          </p>
          <p className="card-medium mt-1 text-[0.8125rem] text-current/60">
            {artwork.medium} · {artwork.dimensions}
          </p>
        </div>
        <div className="card-price relative shrink-0 pt-1 text-right">
          <PriceTag amount={artwork.pricePKR} className="text-[1.0625rem]" />
          {/* appears on hover in the empty space under the price (no layout change) */}
          <p aria-hidden className="view-hint absolute top-full right-0 mt-2 text-[0.8125rem] font-semibold whitespace-nowrap">
            View artwork <span className="nudge">→</span>
          </p>
        </div>
      </div>

      {/* Keyboard focus ring for the whole card */}
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-2 rounded-sm opacity-0 ring-2 ring-current group-has-[a:focus-visible]:opacity-100"
      />
    </article>
  );
}
