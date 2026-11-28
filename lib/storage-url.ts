/*
  Web address of a file in a PUBLIC storage area (profile photos, and
  artwork photos from Stage 8c). Private areas (portfolio, ID checks) never
  use this; they get short-lived signed links instead.
*/
export function publicStorageUrl(
  bucket: "avatars" | "artworks" | "review-photos",
  path: string,
): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
