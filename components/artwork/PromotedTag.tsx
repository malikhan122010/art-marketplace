import { cn } from "@/lib/cn";

/*
  "Promoted": an honest label for pieces whose artist paid for a boost (D75).
  Always sits beside or under the words, never on the artwork itself.
*/
export function PromotedTag({
  className,
  small = false,
  tone = "dark",
}: {
  className?: string;
  small?: boolean;
  tone?: "dark" | "light";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-semibold tracking-[0.12em] uppercase ring-1",
        small ? "px-1.5 py-px text-[0.5625rem]" : "px-2 py-0.5 text-[0.625rem]",
        tone === "dark" ? "bg-saffron/20 text-ink/75 ring-ink/15" : "bg-white/15 text-paper ring-paper/30",
        className,
      )}
    >
      Promoted
    </span>
  );
}
