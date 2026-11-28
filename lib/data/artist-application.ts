import "server-only";
import { createClient } from "@/lib/supabase/server";

/*
  The signed-in person's own artist shop and application (Stage 8a).
  Reads with their login, so the database rules only ever return THEIR rows.
  Private photos get short-lived links (valid for one hour) for previews.
*/

export type ShopStatus =
  "pending" | "changes_requested" | "approved" | "rejected" | "suspended";

export interface MyApplication {
  shop: {
    id: string;
    slug: string;
    name: string;
    city: string;
    discipline: string;
    bio: string;
    story: string;
    yearsPractising: number;
    artForms: string[];
    status: ShopStatus;
    customOrders: boolean;
    commissionTime: string;
    avatarPath: string | null;
  };
  application: {
    portfolioPhotos: string[];
    portfolioLinks: string[];
    phone: string;
    streetAddress: string;
    phoneConfirmed: boolean;
    reviewNote: string | null;
    reviewReasons: string[];
    submittedAt: string;
  } | null;
  verification: {
    cnicFront: string;
    cnicBack: string;
    selfie: string;
    selfieKind: "photo" | "video";
  } | null;
}

export async function getMyApplication(
  userId: string,
): Promise<MyApplication | null> {
  const supabase = await createClient();
  const { data: shop } = await supabase
    .from("artist_profiles")
    .select(
      "id, slug, name, city, discipline, bio, story, years_practising, art_forms, verification_status, custom_orders, commission_time, avatar_path",
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (!shop) return null;

  const [{ data: app }, { data: ver }] = await Promise.all([
    supabase
      .from("artist_applications")
      .select(
        "portfolio_photos, portfolio_links, phone, street_address, phone_confirmed, review_note, review_reasons, submitted_at",
      )
      .eq("artist_id", shop.id)
      .maybeSingle(),
    supabase
      .from("artist_verifications")
      .select("cnic_front, cnic_back, selfie, selfie_kind")
      .eq("artist_id", shop.id)
      .maybeSingle(),
  ]);

  return {
    shop: {
      id: shop.id,
      slug: shop.slug,
      name: shop.name,
      city: shop.city,
      discipline: shop.discipline,
      bio: shop.bio ?? "",
      story: shop.story ?? "",
      yearsPractising: shop.years_practising ?? 0,
      artForms: shop.art_forms ?? [],
      status: shop.verification_status as ShopStatus,
      customOrders: shop.custom_orders ?? false,
      commissionTime: shop.commission_time ?? "",
      avatarPath: shop.avatar_path ?? null,
    },
    application: app
      ? {
          portfolioPhotos: app.portfolio_photos ?? [],
          portfolioLinks: app.portfolio_links ?? [],
          phone: app.phone,
          streetAddress: app.street_address ?? "",
          phoneConfirmed: app.phone_confirmed,
          reviewNote: app.review_note,
          reviewReasons: app.review_reasons ?? [],
          submittedAt: app.submitted_at,
        }
      : null,
    verification: ver
      ? {
          cnicFront: ver.cnic_front,
          cnicBack: ver.cnic_back,
          selfie: ver.selfie,
          selfieKind: ver.selfie_kind as "photo" | "video",
        }
      : null,
  };
}

/** One-hour private links for a list of files in a bucket (empty string if a file is missing). */
export async function signedUrls(
  bucket: "portfolio" | "verification",
  paths: string[],
): Promise<string[]> {
  if (!paths.length) return [];
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from(bucket)
    .createSignedUrls(paths, 3600);
  return paths.map((p) => data?.find((d) => d.path === p)?.signedUrl ?? "");
}
