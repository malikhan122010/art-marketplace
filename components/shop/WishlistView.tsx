"use client";

import { useEffect, useState } from "react";
import { Heart, X } from "lucide-react";
import { ArtworkCard } from "@/components/artwork/ArtworkCard";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { loadWishlist } from "@/lib/actions/wishlist";
import { removeFromWishlist, toggleWishlist, useWishlist } from "@/lib/wishlist";
import type { Artwork } from "@/lib/types";

/*
  THE WISHLIST PAGE (Stage 11a). Shows the saved pieces large, on their
  mats, three across on desktop. Pieces that have left the gallery (sold or
  taken down) are removed quietly with a note.
*/
export function WishlistView({ loggedIn }: { loggedIn: boolean }) {
  const ids = useWishlist();
  const key = ids.join(",");
  const [data, setData] = useState<{ key: string; artworks: Artwork[] } | null>(null);
  const [gone, setGone] = useState(0);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    loadWishlist(key.split(",")).then((r) => {
      if (!alive) return;
      if (r.missing.length) {
        removeFromWishlist(r.missing);
        setGone((n) => n + r.missing.length);
      }
      setData({ key, artworks: r.artworks });
    });
    return () => {
      alive = false;
    };
  }, [key]);

  const artworks = data ? data.artworks.filter((a) => ids.includes(a.id)) : [];

  return (
    <div>
      {!loggedIn && (
        <p className="mb-8 max-w-2xl rounded-[0.5rem] bg-paper px-4 py-3 text-sm ring-1 ring-ink/8">
          Saved on this device.{" "}
          <TransitionLink href="/login?next=%2Fwishlist" className="font-semibold underline underline-offset-4">
            Log in
          </TransitionLink>{" "}
          to keep your wishlist on all your devices.
        </p>
      )}
      {gone > 0 && (
        <p role="status" className="mb-8 max-w-2xl rounded-[0.5rem] bg-saffron/15 px-4 py-3 text-sm ring-1 ring-saffron/40">
          {gone === 1 ? "One piece was" : `${gone} pieces were`} removed because they&rsquo;re no longer in the gallery.
        </p>
      )}

      {!key ? (
        <div className="rounded-[0.75rem] bg-paper p-10 text-center ring-1 ring-ink/8">
          <Heart aria-hidden className="mx-auto text-ink/30" size={32} strokeWidth={1.5} />
          <p className="mt-4 font-display text-3xl">Nothing saved yet</p>
          <p className="mt-3 text-ink/65">Tap the heart on any artwork to keep it here for later.</p>
          <div className="mt-8">
            <Button href="/explore" variant="accent">
              Explore the gallery
            </Button>
          </div>
        </div>
      ) : !data ? (
        <p className="text-ink/60">Loading your wishlist…</p>
      ) : (
        <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {artworks.map((a) => (
            <li key={a.id} className="relative">
              <ArtworkCard artwork={a} />
              <button
                type="button"
                onClick={() => toggleWishlist(a.id)}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink/60 hover:text-ink"
              >
                <X size={15} aria-hidden /> Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
