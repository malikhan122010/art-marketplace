import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import type { Artwork, CategorySlug, MatTone } from "@/lib/types";

/*
  StudioPreview — how a category's cover artwork is presented on its tile.
  Most studios hang the piece on a wall (a framed mat). Sculpture & Figures
  places it on a plinth under a spotlight, with a cast shadow, so the tile
  reads as a 3D exhibition rather than a wall of drawings.

  The artwork itself is still shown in full and never cropped.
*/

/** Which studios use which surface classes (styles/textures.css, styles/studio-art.css). */
export const studioTexture: Record<CategorySlug, string> = {
  paintings: "texture-paint bg-studio-art",
  sketches: "texture-paper",
  woodwork: "texture-wood",
  manga: "texture-halftone",
  sculpture: "texture-stone",
  crafts: "texture-truckart bg-studio-art",
};

/*
  StudioMark — the small signature beside "Enter the studio".
  Paintings shows a row of paint dabs, Truck Art a little painted flower,
  every other studio a simple accent line.
*/
const paintDabs = ["#e9a23b", "#e4572e", "#d4607a", "#1e8c8a", "#24306a"];

export function StudioMark({ studio }: { studio: CategorySlug }) {
  if (studio === "paintings") {
    return (
      <span aria-hidden className="flex shrink-0 items-center gap-0.5">
        {paintDabs.map((c, i) => (
          <span
            key={c}
            className="block h-2 w-3 rounded-[50%_45%_55%_40%]"
            style={{ background: c, transform: `rotate(${i * 23 - 40}deg)` }}
          />
        ))}
      </span>
    );
  }
  if (studio === "crafts") {
    return (
      <svg aria-hidden width="22" height="22" viewBox="-12 -12 24 24">
        {[0, 60, 120].map((r) => (
          <ellipse key={r} rx="3.6" ry="9" fill="#ff5c93" transform={`rotate(${r})`} />
        ))}
        <circle r="3.6" fill="#ffd23f" />
      </svg>
    );
  }
  return <span aria-hidden className="h-[3px] w-6 rounded-full bg-studio-accent" />;
}

function matFor(studio: CategorySlug, artwork: Artwork): MatTone {
  if (studio === "woodwork") return "charcoal";
  return artwork.mat;
}

export function StudioPreview({
  studio,
  artwork,
  sizes = "(min-width: 1024px) 28vw, (min-width: 640px) 45vw, 90vw",
  stageRatio = 5 / 4,
}: {
  studio: CategorySlug;
  artwork: Artwork;
  sizes?: string;
  stageRatio?: number;
}) {
  if (studio !== "sculpture") {
    return (
      <ArtworkFrame image={artwork.image} mat={matFor(studio, artwork)} stageRatio={stageRatio} interactive sizes={sizes} />
    );
  }

  return (
    <div className="relative px-[10%] pt-2">
      {/* Spotlight cone falling onto the piece */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-10 bottom-[18%] bg-[radial-gradient(45%_70%_at_50%_0%,rgb(255_247_234/0.55),transparent_75%)]"
      />
      {/* The piece, shown in full */}
      <div className="relative">
        <ArtworkFrame image={artwork.image} mat="stone" stageRatio={stageRatio} interactive sizes={sizes} className="bg-[#e8dccb]!" />
      </div>
      {/* Plinth: lit top edge, front face with side shading */}
      <div aria-hidden className="relative mx-[6%]">
        <div className="h-2.5 bg-[linear-gradient(to_bottom,#ece1d1,#d8c7ae)]" />
        <div className="h-10 bg-[linear-gradient(to_right,#b49a7b_0%,#d3c1a7_38%,#c7b194_70%,#a2876a_100%)] sm:h-12" />
      </div>
      {/* Cast shadow on the floor */}
      <div
        aria-hidden
        className="mx-auto -mt-1 h-5 w-[95%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(58_38_22/0.45),transparent)] blur-[2px]"
      />
    </div>
  );
}
