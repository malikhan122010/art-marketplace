import "server-only";
import { createClient } from "@/lib/supabase/server";
import { imageSrc } from "@/lib/data/artworks";
import { publicStorageUrl } from "@/lib/storage-url";

/*
  An artist's OWN listings (Stage 8c), read with their login: the database
  rules return only their artworks (any status) and their photos.
*/

export type ListingStatus =
  | "draft"
  | "pending_review"
  | "changes_requested"
  | "published"
  | "rejected"
  | "sold"
  | "archived";

export interface MyArtwork {
  id: string;
  slug: string;
  title: string;
  status: ListingStatus;
  category_slug: string;
  craft: string | null;
  kind: "original" | "print" | "handmade";
  medium: string;
  dimensions: string;
  materials: string[];
  year: number | null;
  description: string;
  process: string;
  price_pkr: number;
  quantity: number;
  shipping_fee_pkr: number;
  dispatch_days: string;
  framing: string;
  cod_available: boolean;
  custom_orders: boolean;
  mat: "ivory" | "stone" | "charcoal";
  palette: string[];
  review_reasons: string[];
  review_note: string | null;
  images: {
    path: string;
    src: string;
    width: number;
    height: number;
    alt: string;
    cutout: PhotoCutout | null;
  }[];
}

/** A see-through copy of a photo (D76). */
export interface PhotoCutout {
  path: string;
  src: string;
  width: number;
  height: number;
}

const FIELDS =
  "id, slug, title, status, category_slug, craft, kind, medium, dimensions, materials, year, description, process, price_pkr, quantity, shipping_fee_pkr, dispatch_days, framing, cod_available, custom_orders, mat, palette, review_reasons, review_note, updated_at, artist:artist_profiles!artworks_artist_id_fkey!inner(user_id), images:artwork_images(src, storage_path, width, height, alt, sort_order, cutout_path, cutout_width, cutout_height)";

function toMine(r: Record<string, unknown>): MyArtwork {
  const images = (
    (r.images as {
      src: string;
      storage_path: string | null;
      width: number;
      height: number;
      alt: string;
      sort_order: number;
      cutout_path: string | null;
      cutout_width: number | null;
      cutout_height: number | null;
    }[]) ?? []
  )
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((i) => ({
      path: i.storage_path ?? "",
      src: imageSrc(i.src),
      width: i.width,
      height: i.height,
      alt: i.alt,
      cutout:
        i.cutout_path && i.cutout_width && i.cutout_height
          ? { path: i.cutout_path, src: publicStorageUrl("artworks", i.cutout_path), width: i.cutout_width, height: i.cutout_height }
          : null,
    }));
  return {
    id: r.id as string,
    slug: r.slug as string,
    title: r.title as string,
    status: r.status as ListingStatus,
    category_slug: r.category_slug as string,
    craft: (r.craft as string | null) ?? null,
    kind: r.kind as MyArtwork["kind"],
    medium: (r.medium as string) ?? "",
    dimensions: (r.dimensions as string) ?? "",
    materials: (r.materials as string[]) ?? [],
    year: (r.year as number | null) ?? null,
    description: (r.description as string) ?? "",
    process: (r.process as string) ?? "",
    price_pkr: r.price_pkr as number,
    quantity: r.quantity as number,
    shipping_fee_pkr: r.shipping_fee_pkr as number,
    dispatch_days: (r.dispatch_days as string) ?? "3–5 working days",
    framing: (r.framing as string | null) ?? "",
    cod_available: r.cod_available as boolean,
    custom_orders: r.custom_orders as boolean,
    mat: r.mat as MyArtwork["mat"],
    palette: (r.palette as string[]) ?? [],
    review_reasons: (r.review_reasons as string[]) ?? [],
    review_note: (r.review_note as string | null) ?? null,
    images,
  };
}

export async function getMyArtworks(userId: string): Promise<MyArtwork[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artworks")
    .select(FIELDS)
    .eq("artist.user_id", userId)
    .neq("status", "archived")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`Could not load your artworks: ${error.message}`);
  return (data ?? []).map((r) => toMine(r as Record<string, unknown>));
}

export async function getMyArtwork(
  userId: string,
  id: string,
): Promise<MyArtwork | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("artworks")
    .select(FIELDS)
    .eq("id", id)
    .eq("artist.user_id", userId)
    .maybeSingle();
  return data ? toMine(data as Record<string, unknown>) : null;
}
