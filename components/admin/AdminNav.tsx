"use client";

import { usePathname } from "next/navigation";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { cn } from "@/lib/cn";

/*
  Tabs across the admin area (Stage 9). Only rendered after the server has
  confirmed the person is an admin, so the admin pages aren't advertised.
*/
export function AdminNav({
  counts,
}: {
  counts: { applications: number; listings: number; commission: number; problems: number; refusals: number; boosts: number };
}) {
  const path = usePathname();
  const tabs = [
    { href: "/admin", label: "Overview" },
    {
      href: "/admin/applications",
      label: "Applications",
      badge: counts.applications,
    },
    { href: "/admin/listings", label: "New listings", badge: counts.listings },
    { href: "/admin/artists", label: "Artists" },
    { href: "/admin/artworks", label: "Artworks" },
    { href: "/admin/commission", label: "Commission", badge: counts.commission },
    { href: "/admin/boosts", label: "Boosts", badge: counts.boosts },
    { href: "/admin/problems", label: "Problems", badge: counts.problems },
    { href: "/admin/cod", label: "COD refusals", badge: counts.refusals },
    { href: "/admin/reviews", label: "Reviews" },
    { href: "/admin/settings", label: "Settings" },
    { href: "/admin/activity", label: "Activity" },
  ];
  return (
    <nav
      aria-label="Admin"
      className="-mx-5 mt-6 overflow-x-auto px-5 sm:-mx-8 sm:px-8"
    >
      <ul className="flex min-w-max gap-1 border-b border-ink/10">
        {tabs.map((t) => {
          const active =
            t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <TransitionLink
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-11 items-center gap-2 px-3.5 text-sm font-semibold transition-colors",
                  active ? "text-ink" : "text-ink/60 hover:text-ink",
                )}
              >
                {t.label}
                {!!t.badge && (
                  <span className="grid min-w-5 place-items-center rounded-full bg-saffron px-1.5 text-[0.6875rem] font-bold text-ink">
                    {t.badge}
                  </span>
                )}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-ink transition-opacity",
                    active ? "opacity-100" : "opacity-0",
                  )}
                />
              </TransitionLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
