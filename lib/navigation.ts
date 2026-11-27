/*
  Site navigation in one place. The header, mobile menu and footer all read
  from here, so adding a link means editing only this file.
*/

export interface NavItem {
  label: string;
  href: string;
}

/** Main navigation (brief §11). The logo also links Home. */
export const mainNav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Paintings", href: "/category/paintings" },
  { label: "Sketches", href: "/category/sketches" },
  { label: "Woodwork", href: "/category/woodwork" },
  { label: "Manga & Anime", href: "/category/manga" },
  { label: "Truck Art", href: "/category/crafts" },
  { label: "Artists", href: "/artists" },
];

export const sellLink: NavItem = { label: "Sell Your Artwork", href: "/sell" };

export const footerNav: { title: string; links: NavItem[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "All artwork", href: "/explore" },
      { label: "Paintings", href: "/category/paintings" },
      { label: "Sketches", href: "/category/sketches" },
      { label: "Woodwork", href: "/category/woodwork" },
      { label: "Manga & Anime", href: "/category/manga" },
      { label: "Sculpture & Figures", href: "/category/sculpture" },
      { label: "Truck Art & Crafts", href: "/category/crafts" },
    ],
  },
  {
    title: "For artists",
    links: [
      { label: "Sell your artwork", href: "/sell" },
      { label: "How selling works", href: "/sell#how-it-works" },
      { label: "Commission & fees", href: "/sell#commission" },
      { label: "Artist FAQ", href: "/sell#faq" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Shipping & delivery", href: "/help/shipping" },
      { label: "Cash on Delivery", href: "/help/cash-on-delivery" },
      { label: "Returns", href: "/help/returns" },
      { label: "Custom artwork", href: "/custom" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "About",
    links: [
      { label: "Our story", href: "/about" },
      { label: "Authenticity promise", href: "/about#authenticity" },
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
    ],
  },
];

/** The page-transition style for a navigation link: studio colours for
    category pages, and the link's label shown in the sweep. */
export function transitionFor(item: NavItem): { label: string; variant?: string } {
  const m = item.href.match(/^\/category\/([a-z-]+)/);
  const label = item.href === "/category/crafts" ? "Truck Art & Crafts" : item.label;
  return { label, variant: m ? m[1] : item.href === "/explore" ? "explore" : undefined };
}
