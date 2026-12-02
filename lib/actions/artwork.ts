"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { artworkSchema, submitProblems } from "@/lib/validation/artwork";
import { fieldErrors, type FormState } from "@/lib/validation/auth";

/*
  ARTWORK LISTINGS (Stage 8c). The form uploads photos straight into the
  artist's own folder in the "artworks" storage area, then sends details +
  photo locations here. We check everything, confirm the photos exist in
  their folder, and save through the database function save_my_artwork
  (which decides draft / in review / live, D37).
*/

export async function saveArtwork(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/artworks");
  const submit = fd.get("intent") === "submit";

  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get("payload") ?? "{}"));
  } catch {
    return { message: "Something went wrong. Please try again." };
  }
  const parsed = artworkSchema.safeParse(raw);
  if (!parsed.success)
    return {
      errors: fieldErrors(parsed.error),
      message: "Please check the highlighted parts.",
    };
  const a = parsed.data;
  if (submit) {
    const problems = submitProblems(a);
    if (Object.keys(problems).length)
      return {
        errors: problems,
        message: "A couple of things are needed before review.",
      };
  }

  const mine = `${user.id}/`;
  // a cut-out (D76) needs its size, and must be the artist's own upload too
  for (const i of a.images) {
    if (i.cutout_path && (!i.cutout_width || !i.cutout_height)) delete i.cutout_path;
    if (!i.cutout_path) {
      delete i.cutout_width;
      delete i.cutout_height;
    }
  }
  const paths = a.images.flatMap((i) => (i.cutout_path ? [i.path, i.cutout_path] : [i.path]));
  if (paths.some((p) => !p.startsWith(mine) || p.includes(".."))) {
    return {
      message:
        "Some photos don't belong to your account. Please upload them again.",
    };
  }
  const supabase = await createClient();
  const found = await Promise.all(
    paths.map((p) => supabase.storage.from("artworks").exists(p)),
  );
  if (found.some((r) => !r.data))
    return {
      message: "Some photos didn't finish uploading. Please try again.",
    };

  const { data: id, error } = await supabase.rpc("save_my_artwork", {
    artwork: {
      ...a,
      craft: a.category_slug === "crafts" ? a.craft : null,
      year: a.year ?? "",
    },
    submit,
  });
  if (error) {
    if (error.code === "42501" || error.code === "22023")
      return { message: error.message };
    return {
      message: "We couldn't save this artwork just now. Please try again.",
    };
  }
  updateTag("catalog"); // small changes to a live piece show straight away
  redirect(
    `/dashboard/artworks?saved=${submit ? "submitted" : "draft"}&id=${id}`,
  );
}

export async function removeArtwork(
  id: string,
): Promise<{ ok: boolean; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please log in again." };
  if (!/^[0-9a-f-]{36}$/i.test(id))
    return { ok: false, message: "Unknown artwork." };
  const supabase = await createClient();

  // remember the photo files so a deleted draft doesn't leave them behind
  const { data: imgs } = await supabase
    .from("artwork_images")
    .select("storage_path")
    .eq("artwork_id", id);
  const { data: result, error } = await supabase.rpc("remove_my_artwork", {
    p_artwork: id,
  });
  if (error)
    return { ok: false, message: "Couldn't remove it. Please try again." };
  if (result === "deleted") {
    const paths = (imgs ?? [])
      .map((i) => i.storage_path)
      .filter((p): p is string => !!p && p.startsWith(`${user.id}/`));
    if (paths.length) await supabase.storage.from("artworks").remove(paths);
  }
  updateTag("catalog");
  return {
    ok: true,
    message:
      result === "deleted" ? "Draft deleted." : "Removed from the gallery.",
  };
}
