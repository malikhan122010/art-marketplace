import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/*
  "Become an artist" (Stage 8a, replaces the D25 "opening soon" note).
  Opens the application; visitors who aren't logged in are asked to log in
  or sign up first, then come straight back to it.
*/
export function JoinButton({
  variant = "accent",
  className,
}: {
  variant?: "accent" | "primary";
  /** kept for older call sites (the note is gone) */
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Button href="/dashboard/apply" size="lg" variant={variant}>
        Become an artist
      </Button>
    </div>
  );
}
