import { z } from "zod";
import { normalisePkPhone } from "@/lib/validation/auth";

/* Custom request rules (Stage 11c), checked on the server. */

const money = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).replace(/[^\d]/g, ""))
  .refine((v) => v === "" || Number(v) <= 10000000, "That amount is too large.");

export const customBriefSchema = z
  .object({
    artist_slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
    title: z.string().trim().min(3, "Give your idea a short title.").max(80),
    brief: z
      .string()
      .trim()
      .min(20, "Please describe your idea in a few sentences (at least 20 characters).")
      .max(2000, "Please keep it under 2,000 characters."),
    size_text: z.string().trim().min(1, "Add the size, or tick \"Not sure\" so the artist can suggest one.").max(80),
    budget_min: money.default(""),
    budget_max: money.default(""),
    wanted_by: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal("")),
    ship_city: z.string().trim().max(60).default(""),
    ref_paths: z.array(z.string().max(300)).max(3).default([]),
  })
  .refine((d) => !d.budget_min || !d.budget_max || Number(d.budget_min) <= Number(d.budget_max), {
    message: "The lowest budget is higher than the highest.",
    path: ["budget_max"],
  });

export const customQuoteSchema = z.object({
  requestId: z.string().regex(/^[0-9a-f-]{36}$/i),
  price: z.coerce.number().int().min(500, "At least Rs 500.").max(10000000),
  depositPct: z.coerce.number().int().min(30, "Between 30% and 50%.").max(50, "Between 30% and 50%."),
  shipping: z.coerce.number().int().min(0).max(100000).default(0),
  days: z.coerce.number().int().min(1, "At least 1 day.").max(365, "Up to 365 days."),
  note: z.string().trim().max(1000).default(""),
});

export const customShipSchema = z.object({
  requestId: z.string().regex(/^[0-9a-f-]{36}$/i),
  method: z.enum(["cod", "online"], { error: "Please choose how to pay." }),
  ship_name: z.string().trim().min(2, "Please enter the name for delivery.").max(80),
  ship_phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = normalisePkPhone(v);
      if (!n) {
        ctx.addIssue({ code: "custom", message: "Enter a Pakistani mobile number, e.g. 0300 1234567." });
        return z.NEVER;
      }
      return n;
    }),
  ship_city: z.string().trim().min(2, "Please choose your city.").max(60),
  ship_address: z
    .string()
    .trim()
    .min(10, "Please enter the full address (house, street, area).")
    .max(300, "Please keep it under 300 characters."),
  ship_notes: z.string().trim().max(300).default(""),
});
