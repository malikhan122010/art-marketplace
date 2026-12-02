"use client";

import { noteTaste } from "@/lib/taste";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Check, Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { addToBag, bagHas, useBag } from "@/lib/bag";
import { toggleWishlist, useWishlist } from "@/lib/wishlist";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/*
  Add to bag · Buy now · Wishlist (Stage 10a).
  The bag is kept on this device (lib/bag.ts) and never holds more than the
  piece's stock (an original is one of a kind). "Buy now" adds it and goes
  straight to the bag. The wishlist (lib/wishlist.ts) is kept on the device
  and, once logged in, in the account (Stage 11a).
*/

export function PurchaseActions({
  artworkId,
  slug,
  stock,
  soldOut,
  category,
}: {
  artworkId: string;
  slug: string;
  stock: number;
  soldOut: boolean;
  /** for "what this visitor likes" on their device (D77) */
  category?: string;
}) {
  const router = useRouter();
  const bag = useBag();
  const inBag = bagHas(bag, slug);
  const qtyInBag = bag.find((e) => e.slug === slug)?.qty ?? 0;
  const atLimit = qtyInBag >= stock;
  const saved = useWishlist().includes(artworkId);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 3200);
    return () => window.clearTimeout(t);
  }, [note]);

  async function onHeart() {
    const wasSaved = saved;
    const ok = await toggleWishlist(artworkId);
    if (ok && !wasSaved) noteTaste(category, 4);
    if (!ok) setNote("Couldn't update your wishlist. Please try again.");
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
    noteTaste(category, 5);
    setNote("Added to your bag.");
  }
  function buyNow() {
    if (!inBag) {
      addToBag(slug, stock);
      noteTaste(category, 5);
    }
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
          onClick={onHeart}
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
