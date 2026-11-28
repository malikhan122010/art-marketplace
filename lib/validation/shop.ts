import { z } from "zod";
import { ART_FORMS } from "@/lib/validation/artist";

/* Rules for editing an approved shop (Stage 8b), checked on the server. */
export const shopSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your shop name.")
    .max(60, "Please keep it under 60 characters."),
  city: z.string().trim().min(2, "Please enter your city.").max(60),
  discipline: z
    .string()
    .trim()
    .min(2, "Describe your practice in a few words.")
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
  custom_orders: z.boolean().default(false),
  commission_time: z
    .string()
    .trim()
    .max(40, "Please keep it short, e.g. “2–3 weeks”.")
    .default(""),
  avatar_path: z.string().max(300).nullable().default(null),
});
export type ShopInput = z.input<typeof shopSchema>;
