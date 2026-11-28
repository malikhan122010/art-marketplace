"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, MapPin, X } from "lucide-react";
import { searchCities } from "@/lib/pk-cities";
import { cn } from "@/lib/cn";

/*
  City picker: type to search Pakistani cities (with their province), pick
  with a tap or the arrow keys + Enter. Places that aren't listed can still be
  used ("Use “Shigar”"). Built as an accessible combobox (screen readers hear
  the list and the highlighted option).
*/
export function CityPicker({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (city: string) => void;
  error?: string;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const results = searchCities(query);
  const typed = query.trim();
  const exact = results.some(
    (c) => c.name.toLowerCase() === typed.toLowerCase(),
  );
  const options = [
    ...results.map((c) => ({
      key: c.name,
      name: c.name,
      sub: c.province,
      custom: false,
    })),
    ...(typed.length >= 2 && !exact
      ? [
          {
            key: `custom-${typed}`,
            name: typed,
            sub: "Not on the list: use as typed",
            custom: true,
          },
        ]
      : []),
  ];

  // close when clicking anywhere else
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery(value);
      }
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [open, value]);

  function choose(name: string) {
    onChange(name);
    setQuery(name);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      setActive((a) => Math.min(a + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      if (open && options[active]) {
        e.preventDefault();
        choose(options[active].name);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery(value);
    }
  }

  return (
    <div ref={wrap} className="relative">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <div className="relative mt-2">
        <MapPin
          aria-hidden
          size={17}
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink/45"
        />
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && options[active] ? `${id}-opt-${active}` : undefined
          }
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          value={query}
          placeholder="Start typing your city…"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
            if (!e.target.value.trim()) onChange("");
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "h-12 w-full rounded-[0.5rem] border bg-transparent pr-20 pl-11 text-[0.9375rem] outline-none transition-colors",
            error ? "border-madder" : "border-ink/20 focus:border-ink/70",
          )}
        />
        <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center">
          {query && (
            <button
              type="button"
              aria-label="Clear city"
              onClick={() => {
                setQuery("");
                onChange("");
                setOpen(true);
                input.current?.focus();
              }}
              className="grid size-8 place-items-center rounded-full text-ink/50 hover:text-ink"
            >
              <X size={16} />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label={open ? "Close city list" : "Open city list"}
            onClick={() => {
              setOpen((o) => !o);
              input.current?.focus();
            }}
            className="grid size-8 place-items-center rounded-full text-ink/50 hover:text-ink"
          >
            <ChevronDown
              size={18}
              className={cn(
                "transition-transform duration-300",
                open && "rotate-180",
              )}
            />
          </button>
        </div>
      </div>

      {open && options.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Cities"
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-[0.75rem] border border-ink/10 bg-paper p-1.5 shadow-[0_24px_50px_-28px_rgb(22_19_15/0.55)]"
        >
          {options.map((o, i) => {
            const selected = !o.custom && o.name === value;
            return (
              <li
                key={o.key}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={selected}
                onPointerDown={(e) => e.preventDefault()} // keep focus in the box
                onClick={() => choose(o.name)}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-[0.5rem] px-3 py-2.5",
                  i === active && "bg-ink/[0.06]",
                )}
              >
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block truncate font-semibold",
                      o.custom && "italic",
                    )}
                  >
                    {o.custom ? `Use “${o.name}”` : o.name}
                  </span>
                  <span className="block truncate text-[0.8125rem] text-ink/55">
                    {o.sub}
                  </span>
                </span>
                {selected && (
                  <Check aria-hidden size={16} className="shrink-0" />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {error && <p className="mt-1.5 text-sm text-madder">{error}</p>}
    </div>
  );
}
