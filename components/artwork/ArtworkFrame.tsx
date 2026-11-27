import Image from "next/image";
import type { ArtworkImage, MatTone } from "@/lib/types";
import { cn } from "@/lib/cn";

/*
  ArtworkFrame — the most important component on the site.

  RULE: artwork is NEVER cropped. The image always keeps its true proportions.

  It sits on a neutral "mat" (ivory / stone / charcoal) so colourful sections
  around it can never tint or clash with the art.

  Two layouts:
  - fit="stage"   : a fixed-shape wall space (e.g. 4:5). The artwork is centred
                    inside it at its real proportions, like hanging a piece on a
                    gallery wall. Keeps rows of different-shaped art aligned.
  - fit="natural" : the frame takes the artwork's own shape (detail pages).
*/

const matStyles: Record<MatTone, string> = {
  ivory: "bg-mat-ivory",
  stone: "bg-mat-stone",
  charcoal: "bg-mat-charcoal",
};

// A soft shadow makes the piece feel physically "hung" on the mat.
const hungShadow: Record<MatTone, string> = {
  ivory: "shadow-[0_1px_2px_rgb(30_20_10/0.10),0_18px_36px_-18px_rgb(30_20_10/0.45)]",
  stone: "shadow-[0_1px_2px_rgb(30_20_10/0.12),0_18px_36px_-18px_rgb(30_20_10/0.5)]",
  charcoal: "shadow-[0_1px_2px_rgb(0_0_0/0.5),0_22px_40px_-16px_rgb(0_0_0/0.8)]",
};

interface ArtworkFrameProps {
  image: ArtworkImage;
  mat?: MatTone;
  fit?: "stage" | "natural";
  /** Shape of the wall space in stage mode, as width / height. Default 4/5. */
  stageRatio?: number;
  /** Load immediately (use for the first artworks visible on screen). */
  eager?: boolean;
  /** Tells the browser how wide the image will display, for picking the right file size. */
  sizes?: string;
  /** Turn on the subtle hover lift (used inside cards). */
  interactive?: boolean;
  className?: string;
}

export function ArtworkFrame({
  image,
  mat = "ivory",
  fit = "stage",
  stageRatio = 4 / 5,
  eager = false,
  sizes = "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw",
  interactive = false,
  className,
}: ArtworkFrameProps) {
  const img = (
    <Image
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      className={cn(
        "block h-auto w-auto max-h-full max-w-full object-contain",
        hungShadow[mat],
        interactive &&
          "transition-transform duration-700 ease-gallery group-hover:-translate-y-1 motion-reduce:transform-none",
      )}
    />
  );

  if (fit === "natural") {
    return (
      <figure className={cn("relative p-[7%]", matStyles[mat], className)}>
        <div style={{ aspectRatio: `${image.width} / ${image.height}` }} className="rv-art flex w-full">
          {img}
        </div>
      </figure>
    );
  }

  return (
    <figure
      className={cn("relative w-full overflow-hidden", matStyles[mat], className)}
      style={{ aspectRatio: stageRatio }}
    >
      {/* Soft light falling from above, like gallery spotlights */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 transition-opacity duration-700 ease-gallery",
          mat === "charcoal"
            ? "bg-[radial-gradient(80%_60%_at_50%_0%,rgb(255_255_255/0.07),transparent_70%)]"
            : "bg-[radial-gradient(80%_60%_at_50%_0%,rgb(255_255_255/0.55),transparent_70%)]",
          interactive && "opacity-70 group-hover:opacity-100",
        )}
      />
      <div className="rv-art absolute inset-[9%] flex items-center justify-center">{img}</div>
    </figure>
  );
}
