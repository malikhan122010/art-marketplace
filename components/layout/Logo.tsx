import { TransitionLink } from "@/components/motion/TransitionLink";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";

/*
  Temporary wordmark (the brand name is still a placeholder, D1).
  A small saffron brush-dot gives it a painterly signature.
*/
export function Logo({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <TransitionLink
      href="/"
      transition={{ label: "Home" }}
      onClick={onClick}
      aria-label={`${site.name}, home`}
      className={cn("group inline-flex shrink-0 items-baseline gap-1.5 whitespace-nowrap font-display text-[1.375rem] leading-none tracking-[-0.02em]", className)}
    >
      <span>{site.name}</span>
      <span
        aria-hidden
        className="inline-block size-2 rounded-full bg-saffron transition-transform duration-500 ease-gallery group-hover:scale-150"
      />
    </TransitionLink>
  );
}
