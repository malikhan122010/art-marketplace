import { z } from "zod";
import { normalisePkPhone } from "@/lib/validation/auth";

/* Checkout rules (Stage 10b), checked on the server before place_order. */
export const checkoutSchema = z.object({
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
  method: z.enum(["cod", "online"], { error: "Please choose how to pay." }),
  save_address: z.boolean().default(false),
  address_label: z.string().trim().max(30).default("Home"),
  items: z
    .array(z.object({ slug: z.string().regex(/^[a-z0-9-]{1,80}$/), qty: z.number().int().min(1).max(100) }))
    .min(1, "Your bag is empty.")
    .max(30),
});
