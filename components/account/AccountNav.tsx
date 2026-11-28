"use client";

import { usePathname } from "next/navigation";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { cn } from "@/lib/cn";

/* Tabs across the account area (Stage 11a). */
const TABS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/requests", label: "Custom requests" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/account/addresses", label: "Addresses" },
];

export function AccountNav() {
  const path = usePathname();
  return (
    <nav aria-label="Your account" className="-mx-5 mt-6 overflow-x-auto px-5 sm:-mx-8 sm:px-8">
      <ul className="flex min-w-max gap-1 border-b border-ink/10">
        {TABS.map((t) => {
          const active = t.href === "/account" ? path === "/account" : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <TransitionLink
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex h-11 items-center border-b-2 px-4 text-sm font-semibold transition-colors",
                  active ? "border-ink text-ink" : "border-transparent text-ink/55 hover:text-ink",
                )}
              >
                {t.label}
              </TransitionLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
