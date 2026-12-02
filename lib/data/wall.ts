import "server-only";
import type { WallPiece } from "@/components/wall-lab/WallView";
import { getArtworks } from "@/lib/data/artworks";
import { realSize } from "@/lib/wall";

/*
  Every artwork, ready for the "See it on your wall" room (D71), which is
  now how Explore and every category page show the gallery.

  Product photos that have a cut-out copy (studio backdrop removed) use it,
  so the object sits straight on the cards and the wall (D70). Sketches keep
  their paper: without it the pencil is too hard to see.

  A piece whose size can't be read from its "dimensions" text still hangs,
  at a typical size, marked sizeKnown: false so the room doesn't claim it is
  the real size.
*/
const CUTOUTS = new Set([
  "/samples/blue-pottery-vase.svg",
  "/samples/truck-art-kettle.svg",
  "/samples/clay-figure.svg",
  "/samples/resin-shoreline.svg",
  "/samples/sky-courier-standee.svg",
  "/samples/parrot-tray.svg",
  "/samples/truck-lantern.svg",
  "/samples/mini-truck.svg",
  "/samples/mother-child-bronze.svg",
  "/samples/marble-wave.svg",
  "/samples/gandhara-head.svg",
  "/samples/terracotta-horse.svg",
  "/samples/walnut-reed.svg",
]);
const cutout = (src: string) => (CUTOUTS.has(src) ? src.replace("/samples/", "/samples/cutout/") : src);

export async function getWallPieces(): Promise<WallPiece[]> {
  const all = await getArtworks();
  // promoted pieces (a paid boost is running, D75) come first; otherwise the usual order
  const ordered = [...all.filter((a) => a.promoted), ...all.filter((a) => !a.promoted)];
  return ordered.map((a) => {
    const shape = a.image.cutout ?? a.image;
    const ratio = shape.width / shape.height;
    const read = realSize(a.dimensions, a.image, a.category);
    const standing = a.category === "sculpture";
    // typical size when unknown: 12 in tall for sculpture, 20 in on the long side otherwise
    const guess = standing
      ? { w: 12 * ratio, h: 12, standing }
      : ratio >= 1
        ? { w: 20, h: 20 / ratio, standing }
        : { w: 20 * ratio, h: 20, standing };
    return {
      slug: a.slug,
      title: a.title,
      artist: a.artist.name,
      city: a.artist.city,
      price: a.pricePKR,
      category: a.category,
      size: read ?? guess,
      sizeKnown: read !== null,
      mat: a.mat,
      palette: a.palette,
      // an artist's own cut-out (D76) first, then the sample cut-outs, else the photo itself
      image: a.image.cutout
        ? { src: a.image.cutout.src, width: a.image.cutout.width, height: a.image.cutout.height, alt: a.image.alt }
        : { src: cutout(a.image.src), width: a.image.width, height: a.image.height, alt: a.image.alt },
      ...(a.promoted ? { promoted: true } : {}),
    };
  });
}
