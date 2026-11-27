"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/*
  "Become an Artist" (D25). Artist accounts arrive in Stage 7–8, so for now
  the button shows a friendly note and collects nothing.
*/
export function JoinButton({
  variant = "accent",
  tone = "dark",
  className,
}: {
  variant?: "accent" | "primary";
  /** colour of the note: dark on light sections, light on dark ones */
  tone?: "dark" | "light";
  className?: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className={cn("relative", className)}>
      <Button
        size="lg"
        variant={variant}
        onClick={() => setShown(true)}
        aria-expanded={shown}
      >
        Become an artist
      </Button>
      <AnimatePresence>
        {shown && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.3 }}
            className={cn(
              "mt-3 max-w-sm rounded-[2px] px-4 py-3 text-left text-sm",
              tone === "dark" ? "bg-ink text-paper" : "bg-paper text-ink",
            )}
          >
            Artist registration opens soon. We&rsquo;re putting the finishing
            touches on artist accounts, so check back shortly.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
