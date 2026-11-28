import { z } from "zod";
import { normalisePkPhone } from "@/lib/validation/auth";

/*
  Rules for the artist application (Stage 8a), checked on the SERVER.
  The database checks the important parts again (submit_artist_application).
*/

export const ART_FORMS = [
  "paintings",
  "sketches",
  "manga",
  "truck-art",
  "sculpture",
  "crafts",
] as const;

/** "Ayesha's Studio" → "ayeshas-studio" (a suggestion; the artist can edit it). */
export function toShopAddress(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

const path = z.string().min(3).max(300);

export const applicationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your shop name.")
    .max(60, "Please keep it under 60 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Use small letters, numbers and single dashes only.",
    )
    .min(3, "Use at least 3 characters.")
    .max(40, "Use 40 characters or fewer."),
  city: z.string().trim().min(2, "Please enter your city.").max(60),
  discipline: z
    .string()
    .trim()
    .min(2, "Describe your practice in a few words, e.g. “Landscape painter”.")
    .max(60, "Please keep it under 60 characters."),
  bio: z
    .string()
    .trim()
    .min(40, "Please write at least a couple of sentences (40+ characters).")
    .max(800, "Please keep it under 800 characters."),
  story: z
    .string()
    .trim()
    .max(1500, "Please keep it under 1,500 characters.")
    .default(""),
  years_practising: z.coerce.number().int().min(0).max(80).default(0),
  art_forms: z.array(z.enum(ART_FORMS)).min(1, "Choose at least one.").max(6),
  portfolio_photos: z
    .array(path)
    .min(3, "Please add at least 3 photos of your work.")
    .max(8, "Up to 8 photos."),
  portfolio_links: z
    .array(
      z
        .string()
        .trim()
        .url("Please enter a full link.")
        .max(300)
        .transform((u) => u.replace(/^http:\/\//i, "https://"))
        .refine(
          (u) => u.startsWith("https://"),
          "Links must start with https://",
        ),
    )
    .max(3)
    .default([]),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = normalisePkPhone(v);
      if (!n) {
        ctx.addIssue({
          code: "custom",
          message: "Enter a Pakistani mobile number, e.g. 0300 1234567.",
        });
        return z.NEVER;
      }
      return n;
    }),
  street_address: z
    .string()
    .trim()
    .min(10, "Please enter your full studio or pickup address.")
    .max(200, "Please keep it under 200 characters."),
  cnic_front: path,
  cnic_back: path,
  selfie: path,
  selfie_kind: z.enum(["photo", "video"]),
  consent: z.literal(true, { error: "Please confirm to continue." }),
});

export type ApplicationInput = z.input<typeof applicationSchema>;
