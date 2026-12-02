import { z } from "zod";
import { ART_FORMS } from "@/lib/validation/artist";

/*
  Rules for an artwork listing (Stage 8c), checked on the SERVER. The
  database function save_my_artwork checks the important ones again.
  Money is whole rupees.
*/

export const CRAFTS = [
  "woodwork",
  "pottery",
  "embroidery",
  "resin",
  "paper",
] as const;
export const DISPATCH_OPTIONS = [
  "1–2 working days",
  "2–3 working days",
  "3–5 working days",
  "5–7 working days",
  "1–2 weeks",
  "2–4 weeks",
] as const;

const photo = z.object({
  path: z.string().min(3).max(300),
  width: z.number().int().min(50).max(6000),
  height: z.number().int().min(50).max(6000),
  alt: z.string().max(300).default(""),
  // the see-through copy for the wall room (D76), optional
  cutout_path: z.string().min(3).max(300).optional(),
  cutout_width: z.number().int().min(50).max(6000).optional(),
  cutout_height: z.number().int().min(50).max(6000).optional(),
});

export const artworkSchema = z
  .object({
    id: z.string().uuid().nullable().default(null),
    title: z
      .string()
      .trim()
      .min(2, "Please give the piece a title.")
      .max(80, "Please keep the title under 80 characters."),
    category_slug: z.enum(ART_FORMS, { error: "Please choose a world." }),
    craft: z.enum(CRAFTS).nullable().default(null),
    kind: z.enum(["original", "print", "handmade"], {
      error: "Please choose what kind of piece it is.",
    }),
    medium: z
      .string()
      .trim()
      .min(2, "Please add the medium, e.g. “Oil on canvas”.")
      .max(80),
    dimensions: z
      .string()
      .trim()
      .max(60)
      .regex(
        /^\d+(\.\d+)? × \d+(\.\d+)?( × \d+(\.\d+)?)? (in|cm)$/,
        "Please add the width and height.",
      ),
    materials: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
    year: z.coerce
      .number()
      .int()
      .min(1900, "Please check the year.")
      .max(new Date().getFullYear(), "Please check the year.")
      .nullable()
      .default(null),
    description: z
      .string()
      .trim()
      .max(2000, "Please keep it under 2,000 characters.")
      .default(""),
    process: z
      .string()
      .trim()
      .max(1500, "Please keep it under 1,500 characters.")
      .default(""),
    price_pkr: z.coerce
      .number({ error: "Please enter a price." })
      .int("Whole rupees only.")
      .min(500, "The lowest price is Rs 500.")
      .max(5_000_000, "The highest price is Rs 5,000,000."),
    quantity: z.coerce.number().int().min(0).max(100).default(1),
    shipping_fee_pkr: z.coerce
      .number()
      .int("Whole rupees only.")
      .min(0)
      .max(20_000, "Shipping fee can be up to Rs 20,000.")
      .default(0),
    dispatch_days: z.enum(DISPATCH_OPTIONS).default("3–5 working days"),
    framing: z.string().trim().max(120).default(""),
    cod_available: z.boolean().default(true),
    custom_orders: z.boolean().default(false),
    mat: z.enum(["ivory", "stone", "charcoal"]).default("ivory"),
    palette: z
      .array(z.string().regex(/^#[0-9a-f]{6}$/i))
      .max(6)
      .default([]),
    images: z.array(photo).max(6, "Up to 6 photos.").default([]),
  })
  .superRefine((v, ctx) => {
    if (v.category_slug === "crafts" && !v.craft) {
      ctx.addIssue({
        code: "custom",
        path: ["craft"],
        message: "Please choose the craft type.",
      });
    }
  });

/** Extra checks only when sending for review (drafts can be unfinished). */
export function submitProblems(
  v: z.infer<typeof artworkSchema>,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (v.images.length < 1) out.images = "Please add at least one photo.";
  if (v.description.length < 30)
    out.description =
      "Please describe the piece in a few sentences (30+ characters).";
  return out;
}

export type ArtworkInput = z.input<typeof artworkSchema>;
