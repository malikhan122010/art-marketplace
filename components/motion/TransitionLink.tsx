"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { useTransitionNav, type TransitionOptions } from "./TransitionProvider";

/*
  TransitionLink — use it exactly like Next.js <Link>. A normal click plays
  the paint-sweep page transition; everything else (Ctrl/⌘-click to open a
  new tab, middle-click, right-click menu, links to the same page) works
  like an ordinary link.
*/

/*
  Every link gets a fitting transition even if it doesn't say so:
  - the style comes from where it goes (a studio, an artwork, or Explore)
  - the name shown in the sweep comes from the link's own text
    (or its accessible label), unless one is given.
*/
function withDefaults(href: string, given: TransitionOptions | undefined, el: HTMLAnchorElement): TransitionOptions {
  const path = href.split(/[?#]/)[0];
  let variant = given?.variant;
  if (!variant) {
    const studio = path.match(/^\/category\/([a-z-]+)/);
    if (studio) variant = studio[1];
    else if (path.startsWith("/artwork/")) variant = "artwork";
    else if (path === "/explore") variant = "explore";
  }
  let label = given?.label;
  if (!label) {
    const text = (el.innerText || "").split("\n").map((t) => t.trim()).find(Boolean) ?? "";
    const aria = el.getAttribute("aria-label") ?? "";
    const candidate = (text.replace(/[→›]+$/, "").trim() || aria).trim();
    if (candidate && candidate.length <= 40) label = candidate;
  }
  return { label, variant };
}

type Props = ComponentProps<typeof Link> & {
  href: string;
  transition?: TransitionOptions;
};

export function TransitionLink({ href, transition, onClick, onPointerDown, target, ...rest }: Props) {
  const nav = useTransitionNav();

  // start loading the page as soon as a finger or mouse button goes down
  function handlePointerDown(e: React.PointerEvent<HTMLAnchorElement>) {
    onPointerDown?.(e);
    if (nav && e.button === 0 && !href.startsWith("#") && (!target || target === "_self")) nav.prefetch(href);
  }

  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (
      !nav ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      (target && target !== "_self") ||
      href.startsWith("#")
    ) {
      return;
    }
    e.preventDefault();
    nav.navigate(href, withDefaults(href, transition, e.currentTarget));
  }

  return <Link href={href} target={target} onClick={handleClick} onPointerDown={handlePointerDown} {...rest} />;
}
