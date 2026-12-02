/*
  Shared data shapes. These mirror the database tables planned in
  docs/BLUEPRINT.md §7, so swapping sample data for Supabase later is easy.
*/

export type MatTone = "ivory" | "stone" | "charcoal";

/** The six creative worlds (BLUEPRINT §3.3, D21). */
export type CategorySlug =
  | "paintings"
  | "sketches"
  | "manga"
  | "truck-art"
  | "sculpture"
  | "crafts";

/** Kinds of work inside Handmade Crafts (D21). Woodwork lives here now. */
export type CraftType = "woodwork" | "pottery" | "embroidery" | "resin" | "paper";

export interface ArtworkImage {
  src: string;
  /** Real pixel size — lets us reserve exact space and never crop. */
  width: number;
  height: number;
  alt: string;
  /** See-through copy with the background removed (D76), used by the wall room. */
  cutout?: { src: string; width: number; height: number };
}

export interface ArtistSummary {
  name: string;
  slug: string;
  city: string;
}

export interface Artwork {
  id: string;
  slug: string;
  title: string;
  artist: ArtistSummary;
  category: CategorySlug;
  /** Whole rupees, e.g. 45000 */
  pricePKR: number;
  medium: string;
  /** Human readable, e.g. "24 × 30 in" */
  dimensions: string;
  image: ArtworkImage;
  /** Neutral surround best suited to this piece */
  mat: MatTone;
  /** Main colours of the artwork (extracted at upload later). Used to tint surroundings. */
  palette: string[];
  isOriginal: boolean;
  codAvailable: boolean;
  customOrders: boolean;
  /** When the listing went live (ISO date) — drives "Recently added". */
  listedAt: string;
  /** Only for Handmade Crafts: which craft it is (filterable). */
  craft?: CraftType;
  /** A paid boost is running (D75): shown first in its category and on Explore, tagged "Promoted". */
  promoted?: boolean;
}

export interface Category {
  slug: CategorySlug;
  name: string;
  /** One line shown on category tiles */
  blurb: string;
  /** Which studio theme (styles/studios.css) the category uses */
  studio: CategorySlug;
  /** Artwork used as the tile's cover */
  coverArtworkId: string;
  /** Opening line on the studio page */
  headline: string;
  /** Short welcome paragraph on the studio page */
  intro: string;
  /** "What to look for" notes: three short collector tips */
  notes: { title: string; text: string }[];
  /** Homepage "Six creative worlds" chapter: the art form's background (2–3 sentences) */
  story: string;
  /** Homepage chapter: three short "you'll find" highlights */
  highlights: string[];
}

export interface ArtistStory {
  slug: string;
  name: string;
  city: string;
  discipline: string;
  /** Short pull-quote in the artist's words */
  quote: string;
  story: string;
  featuredArtworkId: string;
  yearsPractising: number;
}

/** What kind of piece it is (shown on the artwork page, used by filters). */
export type ArtworkKind = "original" | "print" | "handmade";

/** Everything extra the artwork page shows (later: columns in the artworks table). */
export interface ArtworkDetail {
  kind: ArtworkKind;
  year: number;
  /** About the piece, in the artist's words */
  description: string;
  /** How it was made */
  process: string;
  materials: string[];
  /** How many are available (1 for an original) */
  quantity: number;
  /** Flat delivery charge, whole rupees (charged separately from the price) */
  shippingFeePKR: number;
  /** Working days for the artist to pack and dispatch */
  dispatchDays: string;
  framing?: string;
}

export interface ArtistProfile {
  slug: string;
  name: string;
  city: string;
  discipline: string;
  bio: string;
  yearsPractising: number;
  customOrders: boolean;
  /** Typical commission turnaround, if custom orders are open */
  commissionTime?: string;
  joined: string;
  /** web address of their profile photo (Stage 8b), if they added one */
  avatar?: string;
}

export interface Review {
  id: string;
  artworkId: string;
  name: string;
  city: string;
  rating: number;
  text: string;
  date: string;
  /** buyer's photo (Stage 11b) */
  photo: string | null;
  /** the artist's one reply (Stage 11b) */
  reply: string | null;
}
