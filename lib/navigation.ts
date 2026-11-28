/*
  Site navigation in one place. The header, mobile menu and footer all read
  from here, so adding a link means editing only this file.
*/

export interface NavItem {
  label: string;
  href: string;
}

/** The six worlds, in chapter order (BLUEPRINT §4a). */
export const categoryNav: NavItem[] = [
  { label: "Paintings", href: "/category/paintings" },
  { label: "Sketches", href: "/category/sketches" },
  { label: "Manga & Anime", href: "/category/manga" },
  { label: "Truck Art", href: "/category/truck-art" },
  { label: "Sculpture & Figures", href: "/category/sculpture" },
  { label: "Handmade Crafts", href: "/category/crafts" },
];

/** Desktop menu (D23): Home · Explore · Categories ▾ · Artists. The
    "Categories" dropdown (components/layout/CategoriesMenu) sits after Explore. */
export const mainNav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Artists", href: "/artists" },
];

/** Phone menu: Home, Explore, all six worlds, Artists. */
export const mobileNav: NavItem[] = [mainNav[0], mainNav[1], ...categoryNav, mainNav[2]];

export const sellLink: NavItem = { label: "Sell Your Artwork", href: "/sell" };

export const footerNav: { title: string; links: NavItem[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "All artwork", href: "/explore" },
      { label: "Paintings", href: "/category/paintings" },
      { label: "Sketches", href: "/category/sketches" },
      { label: "Manga & Anime", href: "/category/manga" },
      { label: "Truck Art", href: "/category/truck-art" },
      { label: "Sculpture & Figures", href: "/category/sculpture" },
      { label: "Handmade Crafts", href: "/category/crafts" },
      { label: "Woodwork", href: "/category/crafts?craft=woodwork" },
    ],
  },
  {
    title: "For artists",
    links: [
      { label: "Sell your artwork", href: "/sell" },
      { label: "How selling works", href: "/sell#how-it-works" },
      { label: "Commission & fees", href: "/sell#commission" },
      { label: "Artist FAQ", href: "/sell#faq" },
      { label: "Seller agreement", href: "/seller-agreement" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Shipping & delivery", href: "/help/shipping" },
      { label: "Cash on Delivery", href: "/help/cash-on-delivery" },
      { label: "Returns & refunds", href: "/help/returns" },
      { label: "Custom orders", href: "/help/custom-orders" },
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
  const label = item.href === "/category/crafts" ? "Handmade Crafts" : item.href.startsWith("/category/crafts?craft=") ? `Crafts · ${item.label}` : item.label;
  return { label, variant: m ? m[1] : item.href === "/explore" ? "explore" : undefined };
}
