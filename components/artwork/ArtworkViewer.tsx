"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minus, Plus, X } from "lucide-react";
import type { ArtworkImage, MatTone } from "@/lib/types";
import { ArtworkFrame } from "./ArtworkFrame";
import { cn } from "@/lib/cn";

/*
  ArtworkViewer — the left side of the artwork page.

  - The main view always shows the WHOLE piece, uncropped, on its mat.
  - "Detail" views are close-ups (like detail photographs) so you can see
    brushwork, grain or line. They're clearly labelled as details.
  - Clicking the artwork (or "View larger") opens a full-screen viewer on a
    dark gallery wall: click/tap to zoom in where you point, move to look
    around, Escape or × to close. Keyboard: + / − to zoom.

  When the artist uploaded more photos (Stage 8c), those real photographs
  replace the zoomed crops, each shown whole on the mat.
*/

interface View {
  label: string;
  /** focus point for detail views, as % of the image */
  focus?: { x: number; y: number };
}

const VIEWS: View[] = [
  { label: "Full view" },
  { label: "Detail", focus: { x: 30, y: 30 } },
  { label: "Detail", focus: { x: 55, y: 55 } },
  { label: "Detail", focus: { x: 75, y: 78 } },
];

const DETAIL_ZOOM = 2.4;

function DetailImage({
  image,
  focus,
  sizes,
}: {
  image: ArtworkImage;
  focus: { x: number; y: number };
  sizes: string;
}) {
  return (
    <div className="relative size-full overflow-hidden">
      <Image
        src={image.src}
        alt={`${image.alt} (detail)`}
        fill
        sizes={sizes}
        loading="eager"
        className="object-cover"
        style={{
          transform: `scale(${DETAIL_ZOOM})`,
          transformOrigin: `${focus.x}% ${focus.y}%`,
        }}
      />
    </div>
  );
}

export function ArtworkViewer({
  image: mainImage,
  mat,
  photos = [],
}: {
  image: ArtworkImage;
  mat: MatTone;
  photos?: ArtworkImage[];
}) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  // real photos if the artist uploaded extra ones, otherwise zoomed details
  const views: (View & { image: ArtworkImage })[] = photos.length
    ? [
        { label: "Full view", image: mainImage },
        ...photos
          .slice(0, 5)
          .map((p, i) => ({ label: `Photo ${i + 2}`, image: p })),
      ]
    : VIEWS.map((v) => ({ ...v, image: mainImage }));
  const view = views[Math.min(active, views.length - 1)];
  const image = view.image;

  return (
    <div>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group block w-full cursor-zoom-in text-left"
          aria-label="View larger and zoom"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              {view.focus ? (
                <div
                  className={cn(
                    "aspect-[4/5] p-[6%]",
                    mat === "charcoal"
                      ? "bg-mat-charcoal"
                      : mat === "stone"
                        ? "bg-mat-stone"
                        : "bg-mat-ivory",
                  )}
                >
                  <DetailImage
                    image={image}
                    focus={view.focus}
                    sizes="(min-width: 1024px) 55vw, 95vw"
                  />
                </div>
              ) : (
                <ArtworkFrame
                  image={image}
                  mat={mat}
                  stageRatio={4 / 5}
                  eager
                  interactive
                  sizes="(min-width: 1024px) 55vw, 95vw"
                />
              )}
            </motion.div>
          </AnimatePresence>
        </button>
        <span className="pointer-events-none absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-paper/85 px-3 py-1.5 text-xs font-semibold text-ink/75 backdrop-blur-sm">
          <Maximize2 size={13} strokeWidth={2} /> View larger
        </span>
        {view.focus && (
          <span className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-paper/85 px-3 py-1.5 text-xs font-semibold text-ink/75 backdrop-blur-sm">
            Close-up detail
          </span>
        )}
      </div>

      {/* Thumbnails */}
      <div
        className={cn(
          "mt-4 grid gap-3",
          views.length > 4 ? "grid-cols-6" : "grid-cols-4",
        )}
        role="tablist"
        aria-label="Artwork views"
      >
        {views.map((v, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-label={
              i === 0 ? "Full view" : v.focus ? `Close-up detail ${i}` : v.label
            }
            onClick={() => setActive(i)}
            className={cn(
              "aspect-square overflow-hidden rounded-[2px] border-2 transition-[border-color,opacity] duration-300",
              i === active
                ? "border-current"
                : "border-transparent opacity-70 hover:opacity-100",
            )}
          >
            <div
              className={cn(
                "size-full p-[8%]",
                mat === "charcoal"
                  ? "bg-mat-charcoal"
                  : mat === "stone"
                    ? "bg-mat-stone"
                    : "bg-mat-ivory",
              )}
            >
              {v.focus ? (
                <DetailImage image={v.image} focus={v.focus} sizes="120px" />
              ) : (
                <div className="relative size-full">
                  <Image
                    src={v.image.src}
                    alt=""
                    fill
                    sizes="120px"
                    loading="eager"
                    className="object-contain"
                  />
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      <Lightbox image={image} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

/* Full-screen zoom viewer */
const noop = () => () => {};
function Lightbox({
  image,
  open,
  onClose,
}: {
  image: ArtworkImage;
  open: boolean;
  onClose: () => void;
}) {
  // false while the server renders, true in the browser (no mismatch)
  const inBrowser = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [zoom, setZoom] = useState(1);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const closeRef = useRef<HTMLButtonElement>(null);

  const reset = useCallback(() => {
    setZoom(1);
    setOrigin({ x: 50, y: 50 });
  }, []);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(4, z + 0.75));
      if (e.key === "-") setZoom((z) => Math.max(1, z - 0.75));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
      reset();
    };
  }, [open, onClose, reset]);

  const pointAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin({
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    });
  };

  // Rendered straight into <body> so no animated parent can trap it
  // (an animating ancestor would otherwise confine a full-screen layer).
  if (!inBrowser) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${image.alt}, enlarged`}
          className="fixed inset-0 z-[80] flex flex-col bg-mat-charcoal text-paper"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div className="flex items-center justify-between px-5 py-4 sm:px-8">
            <p className="text-sm text-paper/60">
              {zoom > 1
                ? "Move to look around · click to zoom out"
                : "Click where you'd like to look closer"}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(1, z - 0.75))}
                className="grid size-10 place-items-center rounded-full hover:bg-paper/10"
              >
                <Minus size={18} />
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(4, z + 0.75))}
                className="grid size-10 place-items-center rounded-full hover:bg-paper/10"
              >
                <Plus size={18} />
              </button>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="ml-2 grid size-10 place-items-center rounded-full bg-paper/10 hover:bg-paper/20"
              >
                <X size={18} />
              </button>
            </div>
          </div>
          <div
            className={cn(
              "relative flex-1 overflow-hidden",
              zoom > 1 ? "cursor-zoom-out" : "cursor-zoom-in",
            )}
            onPointerMove={(e) =>
              zoom > 1 && e.pointerType === "mouse" && pointAt(e)
            }
            onClick={(e) => {
              if (zoom > 1) reset();
              else {
                pointAt(e as unknown as React.PointerEvent<HTMLDivElement>);
                setZoom(2.5);
              }
            }}
          >
            <div className="absolute inset-4 sm:inset-10">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="100vw"
                className="object-contain transition-transform duration-300 ease-out"
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: `${origin.x}% ${origin.y}%`,
                }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
