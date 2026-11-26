import type { ReactNode } from "react";
import type { Artwork } from "@/lib/types";
import { Stagger, StaggerItem } from "@/components/motion/Reveal";
import { ArtworkCard } from "./ArtworkCard";

/*
  ArtworkRow — three large artworks side by side on desktop, two on tablet,
  one per row on phones. Cards enter one after another, once.
  `renderAbove` lets a section add something above each card (e.g. a rank).
*/
export function ArtworkRow({
  artworks,
  renderAbove,
}: {
  artworks: Artwork[];
  renderAbove?: (artwork: Artwork, index: number) => ReactNode;
}) {
  return (
    <Stagger className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
      {artworks.map((a, i) => (
        <StaggerItem key={a.id} className={i === 2 ? "sm:col-span-2 sm:mx-auto sm:w-[calc(50%-1rem)] lg:col-span-1 lg:mx-0 lg:w-auto" : undefined}>
          {renderAbove?.(a, i)}
          <ArtworkCard artwork={a} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}
