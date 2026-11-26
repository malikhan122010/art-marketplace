/*
  Shared data shapes. These mirror the database tables planned in
  docs/BLUEPRINT.md §7, so swapping sample data for Supabase later is easy.
*/

export type MatTone = "ivory" | "stone" | "charcoal";

export type CategorySlug =
  | "paintings"
  | "sketches"
  | "woodwork"
  | "manga"
  | "sculpture"
  | "crafts";

export interface ArtworkImage {
  src: string;
  /** Real pixel size — lets us reserve exact space and never crop. */
  width: number;
  height: number;
  alt: string;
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
}
