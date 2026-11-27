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

type Props = ComponentProps<typeof Link> & {
  href: string;
  transition?: TransitionOptions;
};

export function TransitionLink({ href, transition, onClick, target, ...rest }: Props) {
  const nav = useTransitionNav();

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
    nav.navigate(href, transition);
  }

  return <Link href={href} target={target} onClick={handleClick} {...rest} />;
}
