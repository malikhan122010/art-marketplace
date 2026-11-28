"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { addToBag, bagHas, useBag } from "@/lib/bag";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/*
  Add to bag · Buy now · Wishlist (Stage 10a).
  The bag is kept on this device (lib/bag.ts) and never holds more than the
  piece's stock (an original is one of a kind). "Buy now" adds it and goes
  straight to the bag. The wishlist is remembered on this device too
  (Stage 11 moves it to the visitor's account).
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

export function PurchaseActions({
  artworkId,
  slug,
  stock,
  soldOut,
}: {
  artworkId: string;
  slug: string;
  stock: number;
  soldOut: boolean;
}) {
  const router = useRouter();
  const bag = useBag();
  const inBag = bagHas(bag, slug);
  const qtyInBag = bag.find((e) => e.slug === slug)?.qty ?? 0;
  const atLimit = qtyInBag >= stock;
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
    const next = list.includes(artworkId)
      ? list.filter((id) => id !== artworkId)
      : [...list, artworkId];
    localStorage.setItem(KEY, JSON.stringify(next));
    listeners.forEach((fn) => fn());
  }

  function add() {
    if (atLimit) {
      setNote(
        stock === 1
          ? "It's already in your bag. This is the only one."
          : `You have all ${stock} in your bag.`,
      );
      return;
    }
    addToBag(slug, stock);
    setNote("Added to your bag.");
  }
  function buyNow() {
    if (!inBag) addToBag(slug, stock);
    router.push("/bag");
  }

  return (
    <div className="relative">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Button size="lg" onClick={add} disabled={soldOut} aria-live="polite">
          {soldOut ? (
            "Sold"
          ) : inBag ? (
            <>
              <Check size={18} aria-hidden /> In your bag
            </>
          ) : (
            "Add to bag"
          )}
        </Button>
        <Button size="lg" variant="accent" onClick={buyNow} disabled={soldOut}>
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
            className={cn(
              "transition-[fill,color,transform] duration-300",
              saved ? "fill-rose text-rose" : "",
            )}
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
            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[2px] bg-ink px-4 py-3 text-sm text-paper"
          >
            {note}
            <TransitionLink
              href="/bag"
              className="font-semibold underline underline-offset-4"
            >
              View bag
            </TransitionLink>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
