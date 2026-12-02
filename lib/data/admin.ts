import "server-only";
import { createClient } from "@/lib/supabase/server";
import { imageSrc } from "@/lib/data/artworks";

/*
  ADMIN PANEL DATA (Stage 9). Read with the admin's own login; the database
  rules only return all rows to admins. Pages call requireAdmin() first.
*/

export async function getAdminOverview() {
  const supabase = await createClient();
  const count = (q: PromiseLike<{ count: number | null }>) =>
    q.then((r) => r.count ?? 0);
  const [
    apps,
    listings,
    liveArtists,
    paused,
    liveArtworks,
    accounts,
    settings,
    paymentsToCheck,
    disputedProblems,
    refusalsToReview,
    boostsToCheck,
  ] = await Promise.all([
    count(
      supabase
        .from("artist_profiles")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "pending"),
    ),
    count(
      supabase
        .from("artworks")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending_review"),
    ),
    count(
      supabase
        .from("artist_profiles")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "approved"),
    ),
    count(
      supabase
        .from("artist_profiles")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "suspended"),
    ),
    count(
      supabase
        .from("artworks")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
    ),
    count(
      supabase.from("profiles").select("id", { count: "exact", head: true }),
    ),
    supabase
      .from("platform_settings")
      .select("commission_rate, cod_max_pkr, boost_price_pkr, boost_days, updated_at")
      .eq("id", 1)
      .single(),
    count(
      supabase
        .from("commission_statements")
        .select("id", { count: "exact", head: true })
        .eq("status", "submitted"),
    ),
    count(
      supabase
        .from("order_issues")
        .select("id", { count: "exact", head: true })
        .eq("status", "disputed"),
    ),
    count(
      supabase
        .from("cod_refusals")
        .select("id", { count: "exact", head: true })
        .eq("status", "reported"),
    ),
    count(
      supabase
        .from("artwork_boosts")
        .select("id", { count: "exact", head: true })
        .eq("status", "submitted"),
    ),
  ]);
  return {
    pendingApplications: apps,
    pendingListings: listings,
    liveArtists,
    pausedShops: paused,
    liveArtworks,
    accounts,
    commissionRate: Number(settings.data?.commission_rate ?? 0),
    codMaxPKR: Number(settings.data?.cod_max_pkr ?? 0),
    boostPricePKR: Number(settings.data?.boost_price_pkr ?? 0),
    boostDays: Number(settings.data?.boost_days ?? 0),
    boostsToCheck,
    paymentsToCheck,
    disputedProblems,
    refusalsToReview,
    settingsUpdatedAt:
      (settings.data?.updated_at as string | undefined) ?? null,
  };
}

export interface AdminArtist {
  id: string;
  slug: string;
  name: string;
  city: string;
  discipline: string;
  status: string;
  isSample: boolean;
  avatarPath: string | null;
  liveWorks: number;
  totalWorks: number;
  /** orders in the last 90 days, and how many the artist declined (D48) */
  orders90: number;
  declined90: number;
  joined: string;
}

/** Every shop that has been approved at some point (live or paused), newest first. */
export async function getAdminArtists(): Promise<AdminArtist[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artist_profiles")
    .select(
      "id, slug, name, city, discipline, verification_status, is_sample, avatar_path, joined, created_at, works:artworks!artworks_artist_id_fkey(status), orders(status, cancelled_by, placed_at)",
    )
    .in("verification_status", ["approved", "suspended"])
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load artists: ${error.message}`);
  return (data ?? []).map((a) => {
    const works = (a.works as { status: string }[] | null) ?? [];
    const since = Date.now() - 90 * 86400000;
    const recent = ((a.orders as { status: string; cancelled_by: string | null; placed_at: string }[] | null) ?? []).filter(
      (o) => o.status !== "awaiting_payment" && new Date(o.placed_at).getTime() >= since,
    );
    return {
      id: a.id,
      slug: a.slug,
      name: a.name,
      city: a.city,
      discipline: a.discipline,
      status: a.verification_status,
      isSample: a.is_sample,
      avatarPath: a.avatar_path,
      liveWorks: works.filter((w) => w.status === "published").length,
      totalWorks: works.filter((w) => w.status !== "archived").length,
      orders90: recent.length,
      declined90: recent.filter((o) => o.cancelled_by === "artist").length,
      joined: a.joined,
    };
  });
}

export interface AdminArtwork {
  id: string;
  slug: string;
  title: string;
  artistName: string;
  artistSlug: string;
  category: string;
  pricePKR: number;
  featuredRank: number | null;
  trendingRank: number | null;
  isSample: boolean;
  mat: "ivory" | "stone" | "charcoal";
  image: { src: string; width: number; height: number } | null;
  listedAt: string | null;
}

/** Every live artwork, with its homepage positions. */
export async function getAdminArtworks(): Promise<AdminArtwork[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artworks")
    .select(
      "id, slug, title, category_slug, price_pkr, featured_rank, trending_rank, is_sample, mat, listed_at, artist:artist_profiles!artworks_artist_id_fkey!inner(name, slug), images:artwork_images(src, width, height, sort_order)",
    )
    .eq("status", "published")
    .order("listed_at", { ascending: false });
  if (error) throw new Error(`Could not load artworks: ${error.message}`);
  return (data ?? []).map((a) => {
    const artist = (Array.isArray(a.artist) ? a.artist[0] : a.artist) as {
      name: string;
      slug: string;
    };
    const main = [...(a.images ?? [])].sort(
      (x, y) => x.sort_order - y.sort_order,
    )[0];
    return {
      id: a.id,
      slug: a.slug,
      title: a.title,
      artistName: artist.name,
      artistSlug: artist.slug,
      category: a.category_slug,
      pricePKR: a.price_pkr,
      featuredRank: a.featured_rank,
      trendingRank: a.trending_rank,
      isSample: a.is_sample,
      mat: a.mat,
      image: main
        ? { src: imageSrc(main.src), width: main.width, height: main.height }
        : null,
      listedAt: a.listed_at,
    };
  });
}

export interface ActivityItem {
  id: string;
  at: string;
  adminName: string;
  action: string;
  target: string;
  targetHref: string | null;
  note: string | null;
}

const ACTION_LABELS: Record<string, string> = {
  grant_admin: "Made an admin",
  artist_approve: "Approved artist",
  artist_changes: "Sent application back",
  artist_reject: "Rejected application",
  artist_reset_to_pending: "Reset application to review",
  phone_confirmed: "Confirmed phone",
  phone_unconfirmed: "Unticked phone",
  verification_files_deleted: "Deleted ID files",
  artwork_approve: "Approved listing",
  artwork_changes: "Sent listing back",
  artwork_reject: "Marked listing not allowed",
  artwork_taken_down: "Took down artwork",
  curation_changed: "Changed homepage picks",
  commission_changed: "Changed commission",
  shop_paused: "Paused shop",
  shop_restored: "Restored shop",
  commission_settled: "Confirmed commission payment",
  commission_not_found: "Commission payment not found",
  commission_waived: "Waived commission",
  commission_extend: "Gave more time to pay",
  cod_limit_changed: "Changed Cash on Delivery limit",
  payment_details_changed: "Changed payment details",
  review_hidden: "Hid a review",
  review_shown: "Showed a review again",
  issue_refund: "Approved a refund (after return)",
  issue_reject: "Decided no refund",
  issue_refunded: "Confirmed a return and refund",
  refusal_confirmed: "Confirmed a refused COD parcel",
  refusal_dismissed: "Dismissed a refused COD parcel",
  cod_phone_reset: "Reset a number's COD refusals",
  boost_approve: "Approved a boost",
  boost_reject: "Rejected a boost",
  boost_settings_changed: "Changed boost price / length",
};

/** The admin log, newest first, in plain words. */
export async function getActivity(limit = 60): Promise<ActivityItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("admin_actions")
    .select("id, admin_id, action, target_type, target_id, note, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load activity: ${error.message}`);
  const rows = data ?? [];
  const adminIds = [...new Set(rows.map((r) => r.admin_id).filter(Boolean))];
  const artistIds = [
    ...new Set(
      rows
        .filter((r) => r.target_type === "artist" && r.target_id)
        .map((r) => r.target_id as string),
    ),
  ];
  const artworkIds = [
    ...new Set(
      rows
        .filter((r) => r.target_type === "artwork" && r.target_id)
        .map((r) => r.target_id as string),
    ),
  ];
  const [{ data: admins }, { data: artists }, { data: works }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name")
        .in(
          "id",
          adminIds.length ? adminIds : ["00000000-0000-0000-0000-000000000000"],
        ),
      supabase
        .from("artist_profiles")
        .select("id, name, slug")
        .in(
          "id",
          artistIds.length
            ? artistIds
            : ["00000000-0000-0000-0000-000000000000"],
        ),
      supabase
        .from("artworks")
        .select("id, title, slug, status")
        .in(
          "id",
          artworkIds.length
            ? artworkIds
            : ["00000000-0000-0000-0000-000000000000"],
        ),
    ]);
  return rows.map((r) => {
    const artist =
      r.target_type === "artist"
        ? artists?.find((a) => a.id === r.target_id)
        : undefined;
    const work =
      r.target_type === "artwork"
        ? works?.find((w) => w.id === r.target_id)
        : undefined;
    return {
      id: r.id,
      at: r.created_at,
      adminName: r.admin_id ? (admins?.find((a) => a.id === r.admin_id)?.full_name ?? "Admin") : "Automatic",
      action: ACTION_LABELS[r.action] ?? r.action,
      target:
        artist?.name ??
        work?.title ??
        (r.target_type === "settings" ? "Platform settings" : r.target_type),
      targetHref: artist
        ? `/artists/${artist.slug}`
        : work && work.status === "published"
          ? `/artwork/${work.slug}`
          : null,
      note: r.note,
    };
  });
}
