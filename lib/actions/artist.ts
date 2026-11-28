"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { applicationSchema } from "@/lib/validation/artist";
import { fieldErrors, type FormState } from "@/lib/validation/auth";

/*
  ARTIST APPLICATION (Stage 8a). The form uploads photos straight to the
  applicant's own private folder, then sends this action the details plus
  the file locations. We check everything, confirm the files really exist in
  their folder, and hand it to the database function that saves it as
  "pending" (under review).
*/

/** Is this shop address free? (used while typing) */
export async function checkShopAddress(address: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("shop_address_available", {
    address: String(address).slice(0, 60),
  });
  return data === true;
}

export async function submitApplication(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/apply");

  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get("payload") ?? "{}"));
  } catch {
    return {
      message:
        "Something went wrong sending your application. Please try again.",
    };
  }
  const parsed = applicationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      errors: fieldErrors(parsed.error),
      message: "Please check the highlighted parts.",
    };
  }
  const a = parsed.data;

  // every file must be inside this person's own folder, and really uploaded
  const mine = `${user.id}/`;
  const files: [bucket: string, path: string][] = [
    ...a.portfolio_photos.map((p): [string, string] => ["portfolio", p]),
    ["verification", a.cnic_front],
    ["verification", a.cnic_back],
    ["verification", a.selfie],
  ];
  if (files.some(([, p]) => !p.startsWith(mine) || p.includes(".."))) {
    return {
      message:
        "Some uploads don't belong to your account. Please upload them again.",
    };
  }
  const supabase = await createClient();
  const found = await Promise.all(
    files.map(([b, p]) => supabase.storage.from(b).exists(p)),
  );
  if (found.some((r) => !r.data)) {
    return {
      message:
        "Some uploads didn't finish. Please check your photos and try again.",
    };
  }

  // consent was required above; the database records when it was given
  const { consent, ...application } = a;
  void consent;
  const { error } = await supabase.rpc("submit_artist_application", {
    application,
  });
  if (error) {
    if (error.code === "23505" && /phone/i.test(error.message))
      return {
        errors: {
          phone:
            "This mobile number is already used in another artist application. Please use your own number.",
        },
      };
    if (error.code === "23505")
      return {
        errors: { slug: "That shop address is taken. Please try another." },
      };
    if (error.code === "AP001")
      return {
        errors: {
          phone:
            "This mobile number is already used in another artist application. Please use your own number.",
        },
      };
    if (error.code === "AP002")
      return { errors: { phone: "Please use a Pakistani mobile number." } };
    if (error.code === "42501") return { message: error.message };
    return {
      message:
        "We couldn't send your application just now. Please try again in a moment.",
    };
  }
  redirect("/dashboard?applied=1");
}
