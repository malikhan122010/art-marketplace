"use client";

import { TransitionLink } from "@/components/motion/TransitionLink";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { mainNav, transitionFor } from "@/lib/navigation";
import type { SearchIndex } from "@/lib/data/artworks";
import { CategoriesMenu } from "./CategoriesMenu";
import { cn } from "@/lib/cn";

/*
  Desktop navigation links with a small saffron mark under the current page.
  Reading the URL (usePathname) only happens here, so the rest of the header
  stays fully pre-rendered. <NavLinksFallback> shows the same links without
  the active mark while the URL is being resolved.
*/

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

const linkClass =
  "relative whitespace-nowrap py-2 text-[0.875rem] font-semibold tracking-[0.005em] text-current/75 transition-colors duration-300 hover:text-current " +
  // an underline glides in from the left on hover
  "before:absolute before:inset-x-0 before:bottom-1 before:h-px before:origin-left before:scale-x-0 before:bg-current/40 before:transition-transform before:duration-400 before:ease-gallery hover:before:scale-x-100";

type Cats = SearchIndex["categories"];

export function NavLinks({ categories }: { categories?: Cats }) {
  const pathname = usePathname();
  return (
    <ul className="flex items-center gap-3.5 min-[1400px]:gap-5 2xl:gap-7">
      {mainNav.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Fragment key={item.href}>
            <li>
              <TransitionLink
                href={item.href}
                transition={transitionFor(item)}
                aria-current={active ? "page" : undefined}
                className={cn(linkClass, active && "text-current")}
              >
                {item.label}
                <span
                  aria-hidden
                  className={cn(
                    "absolute -bottom-0.5 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full bg-saffron transition-[opacity,transform] duration-500 ease-gallery",
                    active ? "scale-100 opacity-100" : "scale-0 opacity-0",
                  )}
                />
              </TransitionLink>
            </li>
            {item.href === "/explore" && (
              <li>
                <CategoriesMenu
                  categories={categories}
                  active={pathname.startsWith("/category/")}
                  linkClass={linkClass}
                />
              </li>
            )}
          </Fragment>
        );
      })}
    </ul>
  );
}

export function NavLinksFallback({ categories }: { categories?: Cats }) {
  return (
    <ul className="flex items-center gap-3.5 min-[1400px]:gap-5 2xl:gap-7">
      {mainNav.map((item) => (
        <Fragment key={item.href}>
          <li>
            <TransitionLink
              href={item.href}
              transition={transitionFor(item)}
              className={linkClass}
            >
              {item.label}
            </TransitionLink>
          </li>
          {item.href === "/explore" && (
            <li>
              <CategoriesMenu categories={categories} linkClass={linkClass} />
            </li>
          )}
        </Fragment>
      ))}
    </ul>
  );
}
