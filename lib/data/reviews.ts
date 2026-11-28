import "server-only";
import { createClient } from "@/lib/supabase/server";
import { publicStorageUrl } from "@/lib/storage-url";
import { imageSrc } from "@/lib/data/artworks";

/*
  REVIEWS seen by the people involved (Stage 11b): the buyer (their own,
  including hidden ones with the reason), the artist (reviews of their work)
  and the admin (everything). Read with their own login.
*/

export interface ReviewRow {
  id: string;
  artworkId: string;
  artworkSlug: string;
  artworkTitle: string;
  artworkImage: string | null;
  artistName: string;
  name: string;
  city: string;
  rating: number;
  text: string;
  photo: string | null;
  photoPath: string | null;
  status: "visible" | "hidden";
  hiddenReason: string | null;
  reply: string | null;
  date: string;
  isSample: boolean;
}

const FIELDS =
  "id, artwork_id, author_name, city, rating, text, photo_path, status, hidden_reason, artist_reply, reviewed_on, is_sample, artwork:artworks!inner(slug, title, images:artwork_images(src, sort_order)), artist:artist_profiles!inner(name)";

function toRow(r: Record<string, unknown>): ReviewRow {
  const a = (Array.isArray(r.artwork) ? r.artwork[0] : r.artwork) as {
    slug: string;
    title: string;
    images: { src: string; sort_order: number }[] | null;
  };
  const artist = (Array.isArray(r.artist) ? r.artist[0] : r.artist) as { name: string };
  const first = [...(a.images ?? [])].sort((x, y) => x.sort_order - y.sort_order)[0];
  const photoPath = (r.photo_path as string | null) ?? null;
  return {
    id: r.id as string,
    artworkId: r.artwork_id as string,
    artworkSlug: a.slug,
    artworkTitle: a.title,
    artworkImage: first ? imageSrc(first.src) : null,
    artistName: artist.name,
    name: r.author_name as string,
    city: (r.city as string | null) ?? "",
    rating: r.rating as number,
    text: r.text as string,
    photo: photoPath ? publicStorageUrl("review-photos", photoPath) : null,
    photoPath,
    status: r.status as ReviewRow["status"],
    hiddenReason: (r.hidden_reason as string | null) ?? null,
    reply: (r.artist_reply as string | null) ?? null,
    date: r.reviewed_on as string,
    isSample: !!r.is_sample,
  };
}

/** The buyer's own reviews for the pieces in one order. */
export async function getMyReviewsForOrder(userId: string, artworkIds: string[]): Promise<ReviewRow[]> {
  if (!artworkIds.length) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select(FIELDS).eq("user_id", userId).in("artwork_id", artworkIds);
  return (data ?? []).map((r) => toRow(r as Record<string, unknown>));
}

/** Reviews of an artist's work, newest first. */
export async function getShopReviews(artistId: string): Promise<ReviewRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select(FIELDS)
    .eq("artist_id", artistId)
    .eq("is_sample", false)
    .order("created_at", { ascending: false })
    .limit(200);
  return (data ?? []).map((r) => toRow(r as Record<string, unknown>));
}

/** Every real review for the admin, newest first. */
export async function getAdminReviews(): Promise<ReviewRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select(FIELDS)
    .eq("is_sample", false)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) throw new Error(`Could not load reviews: ${error.message}`);
  return (data ?? []).map((r) => toRow(r as Record<string, unknown>));
}
