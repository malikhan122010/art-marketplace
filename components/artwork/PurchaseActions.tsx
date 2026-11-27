"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/*
  Add to bag · Buy now · Wishlist.
  The bag and checkout are built in Stage 10, so for now those two buttons
  show a short note instead. The wishlist already works and is remembered
  on this device (Stage 11 moves it to the visitor's account).
*/

const KEY = "wishlist";
const listeners = new Set<() => void>();

function readWishlist(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

export function PurchaseActions({ artworkId, soldOut }: { artworkId: string; soldOut: boolean }) {
  const saved = useSyncExternalStore(
    subscribe,
    () => readWishlist().includes(artworkId),
    () => false,
  );
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 3200);
    return () => window.clearTimeout(t);
  }, [note]);

  function toggleWishlist() {
    const list = readWishlist();
    const next = list.includes(artworkId) ? list.filter((id) => id !== artworkId) : [...list, artworkId];
    localStorage.setItem(KEY, JSON.stringify(next));
    listeners.forEach((fn) => fn());
  }

  const comingSoon = () => setNote("The bag and checkout open in a coming stage. This piece will be waiting.");

  return (
    <div className="relative">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Button size="lg" onClick={comingSoon} disabled={soldOut}>
          {soldOut ? "Sold" : "Add to bag"}
        </Button>
        <Button size="lg" variant="accent" onClick={comingSoon} disabled={soldOut}>
          Buy now
        </Button>
        <button
          type="button"
          onClick={toggleWishlist}
          aria-pressed={saved}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className="icon-pop inline-flex h-14 items-center justify-center gap-2 rounded-full border border-current/25 px-5 text-sm font-semibold transition-colors hover:border-current/70"
        >
          <Heart
            size={20}
            strokeWidth={1.7}
            className={cn("transition-[fill,color,transform] duration-300", saved ? "fill-rose text-rose" : "")}
          />
          <span className="sm:sr-only">{saved ? "Saved" : "Wishlist"}</span>
        </button>
      </div>
      <AnimatePresence>
        {note && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.3 }}
            className="mt-3 rounded-[2px] bg-ink px-4 py-3 text-sm text-paper"
          >
            {note}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
