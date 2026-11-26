import Link from "next/link";
import type { Artwork } from "@/lib/types";
import { ArtworkFrame } from "./ArtworkFrame";
import { PriceTag } from "./PriceTag";
import { cn } from "@/lib/cn";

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
      <ArtworkFrame image={artwork.image} mat={artwork.mat} eager={eager} stageRatio={stageRatio} interactive />

      <div className="flex items-start justify-between gap-6 pt-5">
        <div className="min-w-0">
          <h3 className="font-display text-[1.375rem] leading-tight tracking-[-0.01em]">
            {/* The link covers the whole card (via the ::after) so the entire artwork is clickable */}
            <Link href={`/artwork/${artwork.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {artwork.title}
            </Link>
          </h3>
          <p className="mt-1.5 text-[0.9375rem] text-current/70">
            {artwork.artist.name}
            <span className="text-current/40"> · {artwork.artist.city}</span>
          </p>
          <p className="mt-1 text-[0.8125rem] text-current/50">
            {artwork.medium} · {artwork.dimensions}
          </p>
        </div>
        <PriceTag amount={artwork.pricePKR} className="shrink-0 pt-1 text-[1.0625rem]" />
      </div>

      {/* Keyboard focus ring for the whole card */}
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-2 rounded-sm opacity-0 ring-2 ring-current group-has-[a:focus-visible]:opacity-100"
      />
    </article>
  );
}
