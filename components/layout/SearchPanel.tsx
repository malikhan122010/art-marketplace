"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { useTransitionNav } from "@/components/motion/TransitionProvider";
import { useSearch } from "@/lib/use-search";

/*
  SearchPanel — opened by the search icon in the header, on every page.
  Type to see instant suggestions for artworks, artists and categories;
  press Enter (or "See all results") to open Explore with that search.
  Escape or × closes it. Suggestions come from the database search
  (/api/search, Stage 7b): word roots, partial words and typo-tolerant.
*/

export function SearchPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const nav = useTransitionNav();
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [open, onClose]);

  const search = useSearch(q);
  const results = search.data;
  const nothing =
    results &&
    !results.artworks.length &&
    !results.artists.length &&
    !results.categories.length;

  function seeAll() {
    const href = `/explore?q=${encodeURIComponent(q.trim())}`;
    onClose();
    if (nav) nav.navigate(href, { label: `“${q.trim()}”` });
    else router.push(href);
  }

  const link =
    "flex items-center gap-4 rounded-[2px] px-3 py-2.5 transition-colors hover:bg-ink/[0.05] focus-visible:bg-ink/[0.05]";

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60]"
          role="dialog"
          aria-modal="true"
          aria-label="Search"
        >
          <motion.div
            className="absolute inset-0 bg-ink/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="texture-grain absolute inset-x-0 top-0 max-h-[90dvh] overflow-y-auto bg-paper text-ink shadow-[0_30px_60px_-30px_rgb(22_19_15/0.5)]"
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mx-auto w-full max-w-4xl px-5 pt-6 pb-10 sm:px-8">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (q.trim()) seeAll();
                }}
                className="flex items-center gap-3 border-b-2 border-ink/80 pb-3"
              >
                <Search
                  aria-hidden
                  size={24}
                  strokeWidth={1.6}
                  className="shrink-0 opacity-70"
                />
                <label htmlFor="site-search" className="sr-only">
                  Search artworks, artists and categories
                </label>
                <input
                  id="site-search"
                  ref={inputRef}
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search artworks, artists, cities…"
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent font-display text-2xl outline-none placeholder:text-ink/35 sm:text-4xl"
                />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-ink/[0.06]"
                >
                  <X size={22} />
                </button>
              </form>

              {search.loading && (
                <p className="mt-8 text-ink/60" aria-live="polite">
                  Searching…
                </p>
              )}
              {search.failed && (
                <p className="mt-8 text-ink/65">
                  Search isn&rsquo;t available right now. Please try again in a
                  moment.
                </p>
              )}

              {!q.trim() && (
                <div className="mt-8">
                  <p className="text-eyebrow text-ink/60">Try</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {["Truck art", "Charcoal", "Lahore", "Walnut", "Manga"].map(
                      (s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setQ(s)}
                          className="rounded-full border border-ink/20 px-4 py-2 text-sm font-semibold hover:border-ink/60"
                        >
                          {s}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}

              {nothing && (
                <p className="mt-8 text-ink/65">
                  Nothing matches &ldquo;{q}&rdquo; yet. Try another word, or
                  browse everything on Explore.
                </p>
              )}

              {results && !nothing && (
                <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
                  {results.artworks.length > 0 && (
                    <div>
                      <p className="text-eyebrow px-3 text-ink/60">Artworks</p>
                      <ul className="mt-2">
                        {results.artworks.map((a) => (
                          <li key={a.slug}>
                            <TransitionLink
                              href={`/artwork/${a.slug}`}
                              transition={{
                                label: a.title,
                                variant: "artwork",
                              }}
                              onClick={onClose}
                              className={link}
                            >
                              <span className="relative size-12 shrink-0 bg-mat-ivory">
                                <Image
                                  src={a.image}
                                  alt=""
                                  fill
                                  sizes="48px"
                                  className="object-contain p-1"
                                />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate font-display text-lg italic">
                                  {a.title}
                                </span>
                                <span className="block truncate text-sm text-ink/60">
                                  {a.artist} · {a.city}
                                </span>
                              </span>
                            </TransitionLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="grid content-start gap-8">
                    {results.artists.length > 0 && (
                      <div>
                        <p className="text-eyebrow px-3 text-ink/60">Artists</p>
                        <ul className="mt-2">
                          {results.artists.map((a) => (
                            <li key={a.slug}>
                              <TransitionLink
                                href={`/artists/${a.slug}`}
                                transition={{ label: a.name }}
                                onClick={onClose}
                                className={link}
                              >
                                <span className="min-w-0">
                                  <span className="block font-semibold">
                                    {a.name}
                                  </span>
                                  <span className="block text-sm text-ink/60">
                                    {a.discipline} · {a.city}
                                  </span>
                                </span>
                              </TransitionLink>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {results.categories.length > 0 && (
                      <div>
                        <p className="text-eyebrow px-3 text-ink/60">Studios</p>
                        <ul className="mt-2">
                          {results.categories.map((c) => (
                            <li key={c.slug}>
                              <TransitionLink
                                href={`/category/${c.slug}`}
                                transition={{ label: c.name, variant: c.slug }}
                                onClick={onClose}
                                className={link}
                              >
                                <span className="font-semibold">{c.name}</span>
                              </TransitionLink>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {q.trim() && (
                <button
                  type="button"
                  onClick={seeAll}
                  className="group mt-8 inline-flex items-center gap-2 font-semibold"
                >
                  See all results for &ldquo;{q.trim()}&rdquo;
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
