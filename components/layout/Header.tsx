"use client";

import { TransitionLink } from "@/components/motion/TransitionLink";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Heart, Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { sellLink } from "@/lib/navigation";
import { cn } from "@/lib/cn";
import { AccountLink, AccountLinkFallback } from "./AccountLink";
import { BagLink } from "./BagLink";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { SearchPanel } from "./SearchPanel";
import type { SearchIndex } from "@/lib/data/artworks";
import { NavLinks, NavLinksFallback } from "./NavLinks";

/*
  Header — sticks to the top of the screen.
  At the very top of a page it is transparent (so the hero's colour flows
  behind it). Once you scroll, it gains a soft paper background and a hairline.

  Desktop (≥1280px): logo · Home · Explore · Categories ▾ · Artists · icons · Sell Your Artwork
  Smaller screens:   logo · search · bag · menu button (opens MobileMenu)
*/

function IconLink({
  href,
  label,
  children,
  pop,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
  pop?: boolean;
}) {
  return (
    <TransitionLink
      href={href}
      aria-label={label}
      className={cn(
        "icon-lift grid size-10 place-items-center rounded-full text-current/80 transition-colors duration-300 hover:bg-ink/[0.06] hover:text-current",
        pop && "icon-pop",
      )}
    >
      {children}
    </TransitionLink>
  );
}

const ICON = { size: 19, strokeWidth: 1.6 } as const;

export function Header({ searchIndex }: { searchIndex?: SearchIndex }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "site-header sticky top-0 z-40 h-18 border-b transition-[background-color,border-color,backdrop-filter] duration-500 ease-gallery",
          scrolled
            ? "border-ink/10 bg-paper/[0.97] md:bg-paper/85 md:backdrop-blur-md" // blur is costly on phones while scrolling
            : "border-transparent bg-transparent",
        )}
      >
        <Container className="flex h-full items-center justify-between gap-6">
          <Logo />

          <nav aria-label="Main" className="hidden xl:block">
            <Suspense
              fallback={
                <NavLinksFallback categories={searchIndex?.categories} />
              }
            >
              <NavLinks categories={searchIndex?.categories} />
            </Suspense>
          </nav>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              aria-haspopup="dialog"
              className="icon-lift grid size-10 place-items-center rounded-full text-current/80 transition-colors duration-300 hover:bg-ink/[0.06] hover:text-current"
            >
              <Search {...ICON} />
            </button>
            <span className="hidden sm:contents">
              <IconLink href="/wishlist" label="Wishlist" pop>
                <Heart {...ICON} />
              </IconLink>
            </span>
            <BagLink />
            <span className="hidden xl:contents">
              <Suspense fallback={<AccountLinkFallback />}>
                <AccountLink />
              </Suspense>
              <Button
                href={sellLink.href}
                variant="accent"
                className="ml-2 h-10! px-4! text-sm! min-[1400px]:ml-3 min-[1400px]:px-5!"
              >
                {sellLink.label}
              </Button>
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="ml-1 grid size-10 place-items-center rounded-full text-current transition-colors duration-300 hover:bg-ink/[0.06] xl:hidden"
            >
              <Menu size={22} strokeWidth={1.6} />
            </button>
          </div>
        </Container>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <SearchPanel open={searchOpen} onClose={closeSearch} />
    </>
  );
}
