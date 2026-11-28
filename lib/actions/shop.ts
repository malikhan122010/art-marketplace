"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, type FormState } from "@/lib/validation/auth";
import { shopSchema } from "@/lib/validation/shop";

/*
  SAVE SHOP PROFILE (Stage 8b). Checks the details, makes sure a new profile
  photo really is in the artist's own folder, then saves through the
  database function update_my_shop (approved shops only). The public
  gallery refreshes straight away (cache tag "catalog").
*/
export async function updateShop(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/shop");

  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get("payload") ?? "{}"));
  } catch {
    return { message: "Something went wrong. Please try again." };
  }
  const parsed = shopSchema.safeParse(raw);
  if (!parsed.success)
    return {
      errors: fieldErrors(parsed.error),
      message: "Please check the highlighted parts.",
    };
  const shop = parsed.data;
  if (shop.custom_orders && !shop.commission_time) {
    return {
      errors: {
        commission_time: "Please say roughly how long a custom piece takes.",
      },
    };
  }

  const supabase = await createClient();
  if (shop.avatar_path) {
    if (
      !shop.avatar_path.startsWith(`${user.id}/`) ||
      shop.avatar_path.includes("..")
    ) {
      return {
        message:
          "That photo doesn't belong to your account. Please upload it again.",
      };
    }
    const { data: exists } = await supabase.storage
      .from("avatars")
      .exists(shop.avatar_path);
    if (!exists)
      return {
        message: "Your photo didn't finish uploading. Please try again.",
      };
  }

  const { error } = await supabase.rpc("update_my_shop", { shop });
  if (error) {
    if (error.code === "42501") return { message: error.message };
    return {
      message: "We couldn't save your shop just now. Please try again.",
    };
  }
  updateTag("catalog");
  return { ok: true, message: "Saved. Your public page is updated." };
}
