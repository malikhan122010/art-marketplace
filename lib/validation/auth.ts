import { z } from "zod";
import { missingRules } from "@/lib/password";

/*
  Form rules for accounts, checked on the SERVER (never trust the browser).
  Messages are written for customers, in plain words.
*/

/** Pakistani mobile numbers only (030x–034x and 0355): 03XX XXXXXXX or +92 3XX XXXXXXX → stored as +923XXXXXXXXX. */
export function normalisePkPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  const m = digits.match(/^(?:\+92|0092|92|0)?(3(?:[0-4]\d|55)\d{7})$/);
  return m ? `+92${m[1]}` : null;
}

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please enter a valid email address.")
  .max(254);
/* Must be "strong" (lib/password.ts, D33). The name/email rule and the
   leaked-password check are added where those are known (below / actions). */
const password = z
  .string()
  .max(72, "Please use 72 characters or fewer.")
  .superRefine((p, ctx) => {
    const missing = missingRules(p);
    if (missing) ctx.addIssue({ code: "custom", message: missing });
  });
const fullName = z
  .string()
  .trim()
  .min(2, "Please enter your name.")
  .max(80, "Please shorten your name.");
const phone = z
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
  });

export const signUpSchema = z
  .object({ fullName, email, phone, password })
  .superRefine((v, ctx) => {
    // checked here because only now do we know the name and email
    const missing = missingRules(v.password, [v.fullName, v.email]);
    if (missing && !missingRules(v.password))
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "Please don't use your name or email in your password.",
      });
  });
export const logInSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password.").max(72),
});
export const resetRequestSchema = z.object({ email });
export const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "The two passwords don't match.",
  });
export const profileSchema = z.object({ fullName, phone });

/** Shape every account form action returns to its form. */
export interface FormState {
  ok?: boolean;
  message?: string;
  errors?: Partial<Record<string, string>>;
  values?: Record<string, string>;
}

/** Turns Zod problems into one message per field. */
export function fieldErrors(
  error: z.ZodError,
): Partial<Record<string, string>> {
  const out: Partial<Record<string, string>> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
