import { cn } from "@/lib/cn";

/* An artist's initials in a circle (until artists upload portraits in Stage 8). */
export function Monogram({ name, className }: { name: string; className?: string }) {
  const initials = name
    .replace(/^Ustad\s+/i, "")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full bg-ink font-display text-paper", className)}>
      {initials}
    </span>
  );
}

export function firstName(name: string) {
  return name.replace(/^Ustad\s+/i, "").split(" ")[0];
}
