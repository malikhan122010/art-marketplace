import "server-only";
import { createClient } from "@/lib/supabase/server";
import { imageSrc } from "@/lib/data/artworks";

/*
  ADMIN REVIEW DATA (Stage 8d). Read with the admin's own login: the database
  rules only return these private rows to admins. Private photos and videos
  get links that stop working after one hour.
*/

export interface ReviewItem {
  artistId: string;
  status: string;
  name: string;
  slug: string;
  city: string;
  discipline: string;
  bio: string;
  story: string;
  yearsPractising: number;
  artForms: string[];
  applicantName: string | null;
  phone: string;
  phoneConfirmed: boolean;
  streetAddress: string;
  links: string[];
  submittedAt: string;
  decidedAt: string | null;
  reviewNote: string | null;
  reviewReasons: string[];
  portfolio: string[];
  cnicFront: string | null;
  cnicBack: string | null;
  selfie: string | null;
  selfieKind: "photo" | "video" | null;
  filesDeleted: boolean;
}

async function signAll(bucket: "portfolio" | "verification", paths: string[]) {
  if (!paths.length) return new Map<string, string>();
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from(bucket)
    .createSignedUrls(paths, 3600);
  return new Map(
    (data ?? [])
      .filter((d) => d.signedUrl && d.path)
      .map((d) => [d.path!, d.signedUrl]),
  );
}

/** Applications waiting for a decision (oldest first), or recently decided ones. */
export async function getApplications(
  which: "pending" | "decided",
): Promise<ReviewItem[]> {
  const supabase = await createClient();
  let q = supabase
    .from("artist_applications")
    .select(
      "artist_id, user_id, phone, phone_confirmed, street_address, portfolio_photos, portfolio_links, review_note, review_reasons, submitted_at, decided_at, shop:artist_profiles!inner(name, slug, city, discipline, bio, story, years_practising, art_forms, verification_status)",
    );
  q =
    which === "pending"
      ? q
          .eq("shop.verification_status", "pending")
          .order("submitted_at", { ascending: true })
      : q
          .not("decided_at", "is", null)
          .order("decided_at", { ascending: false })
          .limit(10);
  const { data: apps, error } = await q;
  if (error) throw new Error(`Could not load applications: ${error.message}`);
  if (!apps?.length) return [];

  const ids = apps.map((a) => a.artist_id);
  const userIds = apps.map((a) => a.user_id);
  const [{ data: vers }, { data: people }] = await Promise.all([
    supabase
      .from("artist_verifications")
      .select(
        "artist_id, cnic_front, cnic_back, selfie, selfie_kind, files_deleted_at",
      )
      .in("artist_id", ids),
    supabase.from("profiles").select("id, full_name").in("id", userIds),
  ]);

  const portfolioPaths = apps.flatMap((a) => a.portfolio_photos ?? []);
  const verPaths = (vers ?? [])
    .filter((v) => !v.files_deleted_at)
    .flatMap((v) => [v.cnic_front, v.cnic_back, v.selfie]);
  const [pUrls, vUrls] = await Promise.all([
    signAll("portfolio", portfolioPaths),
    signAll("verification", verPaths),
  ]);

  return apps.map((a) => {
    const shop = (Array.isArray(a.shop) ? a.shop[0] : a.shop) as {
      name: string;
      slug: string;
      city: string;
      discipline: string;
      bio: string;
      story: string | null;
      years_practising: number;
      art_forms: string[];
      verification_status: string;
    };
    const v = vers?.find((x) => x.artist_id === a.artist_id);
    return {
      artistId: a.artist_id,
      status: shop.verification_status,
      name: shop.name,
      slug: shop.slug,
      city: shop.city,
      discipline: shop.discipline,
      bio: shop.bio ?? "",
      story: shop.story ?? "",
      yearsPractising: shop.years_practising ?? 0,
      artForms: shop.art_forms ?? [],
      applicantName: people?.find((p) => p.id === a.user_id)?.full_name ?? null,
      phone: a.phone,
      phoneConfirmed: a.phone_confirmed,
      streetAddress: a.street_address ?? "",
      links: a.portfolio_links ?? [],
      submittedAt: a.submitted_at,
      decidedAt: a.decided_at,
      reviewNote: a.review_note,
      reviewReasons: a.review_reasons ?? [],
      portfolio: (a.portfolio_photos ?? [])
        .map((p: string) => pUrls.get(p) ?? "")
        .filter(Boolean),
      cnicFront:
        v && !v.files_deleted_at ? (vUrls.get(v.cnic_front) ?? null) : null,
      cnicBack:
        v && !v.files_deleted_at ? (vUrls.get(v.cnic_back) ?? null) : null,
      selfie: v && !v.files_deleted_at ? (vUrls.get(v.selfie) ?? null) : null,
      selfieKind: (v?.selfie_kind as "photo" | "video" | undefined) ?? null,
      filesDeleted: !!v?.files_deleted_at,
    };
  });
}

/** CNIC + selfie files whose 30 days are up (D7). */
export async function getDueVerificationFiles() {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase
    .from("artist_verifications")
    .select("artist_id, cnic_front, cnic_back, selfie")
    .is("files_deleted_at", null)
    .lte("delete_after", today);
  return data ?? [];
}

/* ---------- Listings (Stage 8c) ---------- */

export interface ListingItem {
  id: string;
  slug: string;
  title: string;
  artistName: string;
  artistSlug: string;
  category: string;
  craft: string | null;
  kind: string;
  medium: string;
  dimensions: string;
  materials: string[];
  year: number | null;
  description: string;
  process: string;
  pricePKR: number;
  quantity: number;
  shippingFeePKR: number;
  dispatchDays: string;
  framing: string | null;
  codAvailable: boolean;
  mat: "ivory" | "stone" | "charcoal";
  submittedAt: string | null;
  wasLive: boolean;
  images: { src: string; width: number; height: number }[];
}

/** Listings waiting for a decision, oldest first. */
export async function getPendingListings(): Promise<ListingItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artworks")
    .select(
      "id, slug, title, category_slug, craft, kind, medium, dimensions, materials, year, description, process, price_pkr, quantity, shipping_fee_pkr, dispatch_days, framing, cod_available, mat, submitted_at, listed_at, artist:artist_profiles!artworks_artist_id_fkey!inner(name, slug), images:artwork_images(src, width, height, sort_order)",
    )
    .eq("status", "pending_review")
    .order("submitted_at", { ascending: true });
  if (error) throw new Error(`Could not load listings: ${error.message}`);
  return (data ?? []).map((a) => {
    const artist = (Array.isArray(a.artist) ? a.artist[0] : a.artist) as {
      name: string;
      slug: string;
    };
    return {
      id: a.id,
      slug: a.slug,
      title: a.title,
      artistName: artist.name,
      artistSlug: artist.slug,
      category: a.category_slug,
      craft: a.craft,
      kind: a.kind,
      medium: a.medium,
      dimensions: a.dimensions,
      materials: a.materials ?? [],
      year: a.year,
      description: a.description ?? "",
      process: a.process ?? "",
      pricePKR: a.price_pkr,
      quantity: a.quantity,
      shippingFeePKR: a.shipping_fee_pkr,
      dispatchDays: a.dispatch_days,
      framing: a.framing,
      codAvailable: a.cod_available,
      mat: a.mat,
      submittedAt: a.submitted_at,
      wasLive: !!a.listed_at,
      images: [...(a.images ?? [])]
        .sort((x, y) => x.sort_order - y.sort_order)
        .map((i) => ({
          src: imageSrc(i.src),
          width: i.width,
          height: i.height,
        })),
    };
  });
}
