"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  Columns2,
  Search,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";
import { ArtworkCard } from "@/components/artwork/ArtworkCard";
import {
  applyFilters,
  countActive,
  CRAFTS,
  EMPTY_FILTERS,
  KINDS,
  PRICE_BANDS,
  readFilters,
  SORTS,
  writeFilters,
  type BrowseFilters,
} from "@/lib/browse";
import type { BrowseItem } from "@/lib/data/artworks";
import { useSearch } from "@/lib/use-search";
import { cn } from "@/lib/cn";

/*
  BrowseGrid — search, filters, sorting and the artwork grid (BLUEPRINT §4b).
  Used on Explore (everything) and on each category page (locked to it).

  Desktop: a filter bar above the art, removable chips, live result count.
  Phones:  a sticky "Filter & sort" button opening a bottom sheet, plus a
           1-per-row / 2-per-row toggle that's remembered on the device.
*/

export interface BrowseOptions {
  categories: { slug: string; name: string }[];
  artists: { slug: string; name: string }[];
  cities: string[];
}

/* ---- remembered phone layout: 1 or 2 per row (2 unless the visitor chose 1, D69) ---- */
const COLS_KEY = "browse-cols";
const colsListeners = new Set<() => void>();
function useCols(): [1 | 2, (c: 1 | 2) => void] {
  const cols = useSyncExternalStore(
    (fn) => {
      colsListeners.add(fn);
      return () => colsListeners.delete(fn);
    },
    () =>
      typeof localStorage !== "undefined" &&
      localStorage.getItem(COLS_KEY) === "1"
        ? 1
        : 2,
    () => 2,
  );
  const set = (c: 1 | 2) => {
    localStorage.setItem(COLS_KEY, String(c));
    colsListeners.forEach((fn) => fn());
  };
  return [cols as 1 | 2, set];
}

/* ---- a pill-shaped native select (accessible and phone-friendly) ---- */
function Pill({
  label,
  value,
  onChange,
  options,
  allLabel,
  wide,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  allLabel?: string;
  wide?: boolean;
}) {
  return (
    <label className={cn("relative inline-flex", wide && "w-full")}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-11 cursor-pointer appearance-none rounded-full border bg-transparent pr-10 pl-5 text-sm font-semibold transition-colors duration-300",
          value
            ? "border-current"
            : "border-current/20 hover:border-current/60",
          wide && "w-full",
        )}
      >
        {allLabel !== undefined && <option value="">{allLabel}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        size={16}
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 opacity-60"
      />
    </label>
  );
}

function Toggle({
  on,
  onChange,
  children,
  wide,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors duration-300",
        on
          ? "border-current bg-current/[0.06]"
          : "border-current/20 hover:border-current/60",
        wide && "w-full justify-center",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-2 rounded-full transition-transform duration-300",
          on ? "scale-100 bg-studio-accent" : "scale-0",
        )}
      />
      {children}
    </button>
  );
}

/* ---- the filter controls, laid out in a row (desktop) or a column (sheet) ---- */
function Controls({
  f,
  set,
  options,
  lockedCategory,
  stacked,
}: {
  f: BrowseFilters;
  set: (patch: Partial<BrowseFilters>) => void;
  options: BrowseOptions;
  lockedCategory?: string;
  stacked?: boolean;
}) {
  const w = stacked;
  return (
    <div
      className={cn(
        stacked ? "grid gap-3" : "flex flex-wrap items-center gap-2.5",
      )}
    >
      {!lockedCategory && (
        <Pill
          label="Category"
          wide={w}
          value={f.category}
          onChange={(v) =>
            set({ category: v, craft: v === "crafts" ? f.craft : "" })
          }
          allLabel="All categories"
          options={options.categories.map((c) => ({
            value: c.slug,
            label: c.name,
          }))}
        />
      )}
      {((lockedCategory ?? f.category) === "crafts" || f.craft) && (
        <Pill
          label="Craft"
          wide={w}
          value={f.craft}
          onChange={(v) => set({ craft: v })}
          allLabel="All crafts"
          options={[...CRAFTS]}
        />
      )}
      <Pill
        label="Type"
        wide={w}
        value={f.kind}
        onChange={(v) => set({ kind: v })}
        allLabel="Any type"
        options={[...KINDS]}
      />
      <Pill
        label="Price"
        wide={w}
        value={f.price}
        onChange={(v) => set({ price: v })}
        allLabel="Any price"
        options={PRICE_BANDS.map((b) => ({ value: b.value, label: b.label }))}
      />
      <Pill
        label="Artist"
        wide={w}
        value={f.artist}
        onChange={(v) => set({ artist: v })}
        allLabel="All artists"
        options={options.artists.map((a) => ({ value: a.slug, label: a.name }))}
      />
      <Pill
        label="City"
        wide={w}
        value={f.city}
        onChange={(v) => set({ city: v })}
        allLabel="Any city"
        options={options.cities.map((c) => ({ value: c, label: c }))}
      />
      <Toggle wide={w} on={f.cod} onChange={(v) => set({ cod: v })}>
        Cash on Delivery
      </Toggle>
      <Toggle wide={w} on={f.custom} onChange={(v) => set({ custom: v })}>
        Custom orders open
      </Toggle>
    </div>
  );
}

export function BrowseGrid({
  items,
  options,
  lockedCategory,
  withSearch,
}: {
  items: BrowseItem[];
  options: BrowseOptions;
  lockedCategory?: string;
  withSearch?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const f = useMemo(
    () => readFilters(new URLSearchParams(params.toString())),
    [params],
  );
  const [cols, setCols] = useCols();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [query, setQuery] = useState(f.q);
  // keep the box in step when the search changes from elsewhere (e.g. the header panel)
  const [lastQ, setLastQ] = useState(f.q);
  if (f.q !== lastQ) {
    setLastQ(f.q);
    setQuery(f.q);
  }

  const categoryNames = useMemo(
    () => Object.fromEntries(options.categories.map((c) => [c.slug, c.name])),
    [options],
  );
  const effective = useMemo(
    () => (lockedCategory ? { ...f, category: lockedCategory } : f),
    [f, lockedCategory],
  );
  // search: ranked matches from the database (keep showing the last results while a new search runs)
  const search = useSearch(f.q, 0);
  const [lastRanked, setLastRanked] = useState<string[] | null>(null);
  if (search.data && search.data.artworkSlugs !== lastRanked) setLastRanked(search.data.artworkSlugs);
  const ranked = search.data?.artworkSlugs ?? (f.q ? lastRanked : null);
  const waiting = !!f.q && !search.data && !search.failed;
  const results = useMemo(
    () => (f.q && !ranked ? [] : applyFilters(items, effective, ranked)),
    [items, effective, ranked, f.q],
  );
  const active = countActive(f, lockedCategory);

  function set(patch: Partial<BrowseFilters>) {
    const next = { ...f, ...patch };
    if (lockedCategory) next.category = "";
    router.replace(pathname + writeFilters(next), { scroll: false });
  }
  const clearAll = () => {
    setQuery("");
    router.replace(
      pathname + writeFilters({ ...EMPTY_FILTERS, sort: f.sort }),
      { scroll: false },
    );
  };

  // search box: update the address a moment after typing stops
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      if (query !== f.q) set({ q: query });
    }, 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // the chips for active filters
  const chips: { label: string; clear: () => void }[] = [];
  if (f.q)
    chips.push({
      label: `“${f.q}”`,
      clear: () => {
        setQuery("");
        set({ q: "" });
      },
    });
  if (!lockedCategory && f.category)
    chips.push({
      label: categoryNames[f.category] ?? f.category,
      clear: () => set({ category: "" }),
    });
  if (f.craft)
    chips.push({
      label: CRAFTS.find((c) => c.value === f.craft)?.label ?? f.craft,
      clear: () => set({ craft: "" }),
    });
  if (f.kind)
    chips.push({
      label: KINDS.find((k) => k.value === f.kind)?.label ?? f.kind,
      clear: () => set({ kind: "" }),
    });
  if (f.price)
    chips.push({
      label: PRICE_BANDS.find((b) => b.value === f.price)?.label ?? f.price,
      clear: () => set({ price: "" }),
    });
  if (f.artist)
    chips.push({
      label: options.artists.find((a) => a.slug === f.artist)?.name ?? f.artist,
      clear: () => set({ artist: "" }),
    });
  if (f.city) chips.push({ label: f.city, clear: () => set({ city: "" }) });
  if (f.cod)
    chips.push({ label: "Cash on Delivery", clear: () => set({ cod: false }) });
  if (f.custom)
    chips.push({
      label: "Custom orders open",
      clear: () => set({ custom: false }),
    });

  const sortPill = (wide?: boolean) => (
    <Pill
      label="Sort by"
      wide={wide}
      value={f.sort === "featured" ? "" : f.sort}
      onChange={(v) => set({ sort: v || "featured" })}
      options={SORTS.filter((s) => s.value !== "featured")}
      allLabel="Sort: Featured"
    />
  );

  // a new key whenever the results change, so cards re-enter one by one
  const gridKey = writeFilters(effective) || "all";

  return (
    <div>
      {/* ---------- Desktop / tablet bar ---------- */}
      <div className="hidden md:block">
        {withSearch && (
          <label className="relative mb-5 block max-w-xl">
            <span className="sr-only">
              Search artworks, artists and categories
            </span>
            <Search
              aria-hidden
              size={18}
              className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 opacity-60"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search artworks, artists, cities…"
              className="h-12 w-full rounded-full border border-current/20 bg-transparent pr-5 pl-12 text-[0.9375rem] outline-none transition-colors placeholder:text-current/60 focus:border-current/70"
            />
          </label>
        )}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <Controls
            f={f}
            set={set}
            options={options}
            lockedCategory={lockedCategory}
          />
          {sortPill()}
        </div>
      </div>

      {/* ---------- Phone bar (sticky under the header) ---------- */}
      <div className="sticky top-18 z-30 -mx-5 flex items-center gap-2 bg-studio-bg px-5 py-3 sm:-mx-8 sm:px-8 md:hidden">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-paper"
        >
          <SlidersHorizontal size={17} />
          Filter & sort{active > 0 && ` (${active})`}
        </button>
        <div
          role="group"
          aria-label="Cards per row"
          className="flex rounded-full border border-current/20 p-1"
        >
          {[1, 2].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={cols === n}
              aria-label={
                n === 1 ? "One per row, larger images" : "Two per row"
              }
              onClick={() => setCols(n as 1 | 2)}
              className={cn(
                "grid size-9 place-items-center rounded-full transition-colors duration-300",
                cols === n ? "bg-current/[0.12]" : "opacity-55",
              )}
            >
              {n === 1 ? <Square size={16} /> : <Columns2 size={16} />}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- Two-colour line between filters and products (category pages, D60) ---------- */}
      {lockedCategory && (
        <div
          aria-hidden
          className="mt-6 h-[3px] rounded-full"
          style={{ background: "linear-gradient(90deg, var(--studio-accent), var(--studio-accent-2, var(--studio-accent)))" }}
        />
      )}

      {/* ---------- Chips + count ---------- */}
      <div
        className="mt-6 flex flex-wrap items-center gap-2"
        aria-live="polite"
      >
        <p className="mr-2 text-sm font-semibold" aria-busy={waiting}>
          {waiting && !ranked
            ? "Searching…"
            : `${results.length} ${results.length === 1 ? "work" : "works"}`}
        </p>
        {chips.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={c.clear}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-current/[0.07] pr-2.5 pl-3.5 text-[0.8125rem] font-semibold transition-colors hover:bg-current/[0.12]"
          >
            {c.label}
            <X aria-label="Remove" size={14} />
          </button>
        ))}
        {chips.length > 1 && (
          <button
            type="button"
            onClick={clearAll}
            className="ml-1 text-[0.8125rem] font-semibold underline underline-offset-4 opacity-70 hover:opacity-100"
          >
            Clear all
          </button>
        )}
      </div>

      {/* ---------- The grid ---------- */}
      {/* screen readers: a section heading above the artwork cards (their titles are h3) */}
      <h2 className="sr-only">Artworks</h2>
      {search.failed && f.q ? (
        <p className="mt-12 text-[0.9375rem] opacity-70">
          Search isn&rsquo;t available right now. Please try again in a moment.
        </p>
      ) : waiting && !ranked ? null : results.length > 0 ? (
        <div
          key={gridKey}
          data-cols={cols}
          className={cn(
            "browse-grid mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10",
            cols === 2 ? "grid-cols-2 gap-x-3 gap-y-10" : "grid-cols-1",
          )}
        >
          {results.map((a, i) => (
            <div
              key={a.id}
              className="browse-item"
              style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
            >
              <ArtworkCard artwork={a} />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-12 rounded-[2px] border border-current/15 p-10 text-center">
          <p className="font-display text-2xl">
            Nothing on the wall matches that yet
          </p>
          <p className="mt-2 text-[0.9375rem] opacity-70">
            Try removing a filter, or search for something broader.
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-6 inline-flex h-11 items-center rounded-full border border-current/30 px-6 text-sm font-semibold hover:border-current"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* ---------- Phone bottom sheet ---------- */}
      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        count={results.length}
        onClear={clearAll}
      >
        <label className="relative mb-3 block">
          <span className="sr-only">Search</span>
          <Search
            aria-hidden
            size={18}
            className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 opacity-60"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search artworks, artists, cities…"
            className="h-12 w-full rounded-full border border-ink/20 bg-transparent pr-5 pl-12 text-[0.9375rem] outline-none focus:border-ink/70"
          />
        </label>
        <Controls
          f={f}
          set={set}
          options={options}
          lockedCategory={lockedCategory}
          stacked
        />
        <div className="mt-3">{sortPill(true)}</div>
      </FilterSheet>
    </div>
  );
}

function FilterSheet({
  open,
  onClose,
  count,
  onClear,
  children,
}: {
  open: boolean;
  onClose: () => void;
  count: number;
  onClear: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  // Rendered straight into <body>, above everything (animated page sections
  // can't trap it underneath the header).
  const inBrowser = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  if (!inBrowser) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter and sort"
        >
          <motion.div
            className="absolute inset-0 bg-ink/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[1.25rem] bg-paper text-ink"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <p className="font-display text-2xl">Filter & sort</p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="grid size-10 place-items-center rounded-full hover:bg-ink/[0.06]"
              >
                <X size={20} />
              </button>
            </div>
            <div className="overflow-y-auto px-6 pb-4">{children}</div>
            <div className="flex gap-3 border-t border-ink/10 px-6 py-4">
              <button
                type="button"
                onClick={onClear}
                className="h-12 rounded-full px-5 text-sm font-semibold underline underline-offset-4"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-12 flex-1 rounded-full bg-ink text-sm font-semibold text-paper"
              >
                Show {count} {count === 1 ? "work" : "works"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
const noopSubscribe = () => () => {};
