"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mainNav } from "@/lib/navigation";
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
  "relative py-2 text-[0.875rem] font-semibold tracking-[0.005em] text-current/75 transition-colors duration-300 hover:text-current";

export function NavLinks() {
  const pathname = usePathname();
  return (
    <ul className="flex items-center gap-7">
      {mainNav.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link href={item.href} aria-current={active ? "page" : undefined} className={cn(linkClass, active && "text-current")}>
              {item.label}
              <span
                aria-hidden
                className={cn(
                  "absolute -bottom-0.5 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full bg-saffron transition-[opacity,transform] duration-500 ease-gallery",
                  active ? "scale-100 opacity-100" : "scale-0 opacity-0",
                )}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function NavLinksFallback() {
  return (
    <ul className="flex items-center gap-7">
      {mainNav.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className={linkClass}>
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
