import { z } from "zod";
import { normalisePkPhone } from "@/lib/validation/auth";

/* Saved delivery address rules (Stage 11a), checked on the server. */
export const addressSchema = z.object({
  id: z.string().regex(/^[0-9a-f-]{36}$/i).optional().or(z.literal("")),
  label: z.string().trim().min(1, "Give it a short name, e.g. Home.").max(30),
  name: z.string().trim().min(2, "Please enter the name for delivery.").max(80),
  phone: z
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
  city: z.string().trim().min(2, "Please choose your city.").max(60),
  address: z
    .string()
    .trim()
    .min(10, "Please enter the full address (house, street, area).")
    .max(300, "Please keep it under 300 characters."),
  isDefault: z.boolean().default(false),
});
