import Image from "next/image";
import { cn } from "@/lib/cn";

/*
  An artist's profile photo in a circle, or their initials when they haven't
  added a photo yet (Stage 8b). Portraits may be trimmed to the circle;
  ARTWORK is never shown this way (artwork is never cropped).
*/
export function Monogram({
  name,
  src,
  className,
}: {
  name: string;
  src?: string;
  className?: string;
}) {
  if (src) {
    return (
      <span
        aria-hidden
        className={cn(
          "relative block shrink-0 overflow-hidden rounded-full bg-mat-stone",
          className,
        )}
      >
        <Image src={src} alt="" fill sizes="160px" className="object-cover" />
      </span>
    );
  }
  const initials = name
    .replace(/^Ustad\s+/i, "")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-ink font-display text-paper",
        className,
      )}
    >
      {initials}
    </span>
  );
}

export function firstName(name: string) {
  return name.replace(/^Ustad\s+/i, "").split(" ")[0];
}
