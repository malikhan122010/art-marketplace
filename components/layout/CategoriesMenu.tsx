"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { categoryNav, transitionFor } from "@/lib/navigation";
import type { SearchIndex } from "@/lib/data/artworks";
import { cn } from "@/lib/cn";

/*
  "Categories" tab in the desktop menu (BLUEPRINT §4c, D23).
  Hover (mouse) or click opens a calm panel with all six worlds, each with a
  small thumbnail of its cover piece shown whole, plus "View all artwork".
  Escape, clicking elsewhere, or following a link closes it.
*/

type Cat = SearchIndex["categories"][number];

export function CategoriesMenu({
  categories,
  active,
  linkClass,
}: {
  categories?: Cat[];
  active?: boolean;
  linkClass: string;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const hoverOpenedAt = useRef(0);
  const panelId = useId();

  const byHref = new Map(
    (categories ?? []).map((c) => [`/category/${c.slug}`, c]),
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        wrap.current?.querySelector("button")?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // mouse: open on hover, close shortly after leaving (so moving into the panel works)
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(timer.current);
    if (!open) hoverOpenedAt.current = Date.now();
    setOpen(true);
  };
  // a click right after hover opened it keeps it open (instead of toggling it shut)
  const click = () => {
    if (Date.now() - hoverOpenedAt.current < 600) return setOpen(true);
    setOpen((o) => !o);
  };
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(false), 180);
  };

  return (
    <div
      ref={wrap}
      className="relative"
      onPointerEnter={enter}
      onPointerLeave={leave}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={click}
        className={cn(
          linkClass,
          "inline-flex items-center gap-1",
          (active || open) && "text-current",
        )}
      >
        Categories
        <ChevronDown
          aria-hidden
          size={15}
          strokeWidth={2}
          className={cn(
            "transition-transform duration-300",
            open && "rotate-180",
          )}
        />
        <span
          aria-hidden
          className={cn(
            "absolute -bottom-0.5 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full bg-saffron transition-[opacity,transform] duration-500 ease-gallery",
            active ? "scale-100 opacity-100" : "scale-0 opacity-0",
          )}
        />
      </button>

      {/* the panel (pt-4 bridges the gap so the mouse can travel into it) */}
      <div
        id={panelId}
        className={cn(
          "absolute top-full left-1/2 z-50 w-[36rem] -translate-x-1/2 pt-4 transition-[opacity,transform,visibility] duration-300 ease-gallery",
          open
            ? "visible translate-y-0 opacity-100"
            : "invisible -translate-y-1.5 opacity-0",
        )}
      >
        <div className="rounded-[0.75rem] border border-ink/10 bg-paper p-3 text-ink shadow-[0_28px_60px_-30px_rgb(22_19_15/0.45)]">
          <p className="px-3 pt-2 pb-3 text-eyebrow text-ink-soft">
            Six creative worlds
          </p>
          <ul className="grid grid-cols-2 gap-1">
            {categoryNav.map((item) => {
              const c = byHref.get(item.href);
              return (
                <li key={item.href}>
                  <TransitionLink
                    href={item.href}
                    transition={transitionFor(item)}
                    onClick={() => setOpen(false)}
                    className="group flex items-center gap-3.5 rounded-[0.5rem] p-2.5 transition-colors duration-300 hover:bg-ink/[0.05] focus-visible:bg-ink/[0.05]"
                  >
                    <span className="grid size-14 shrink-0 place-items-center rounded-[0.375rem] bg-mat-ivory p-1.5 shadow-[inset_0_0_0_1px_rgb(22_19_15/0.06)]">
                      {c?.cover && (
                        <Image
                          src={c.cover.src}
                          alt=""
                          width={c.cover.width}
                          height={c.cover.height}
                          sizes="56px"
                          // tiny, and ready the moment the menu opens (lazy here also
                          // confused Next's "largest image" check on artwork pages)
                          loading="eager"
                          className="max-h-full w-auto max-w-full object-contain"
                        />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-[1.125rem] leading-tight">
                        {item.label}
                      </span>
                      {c?.blurb && (
                        <span className="mt-0.5 block truncate text-[0.8125rem] text-ink-soft">
                          {c.blurb}
                        </span>
                      )}
                    </span>
                  </TransitionLink>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 border-t border-ink/10 px-3 pt-3 pb-1.5">
            <TransitionLink
              href="/explore"
              transition={{ label: "Explore", variant: "explore" }}
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-2 text-sm font-semibold"
            >
              View all artwork{" "}
              <ArrowRight aria-hidden size={16} className="nudge" />
            </TransitionLink>
          </div>
        </div>
      </div>
    </div>
  );
}
