/*
  PASSWORD RULES (BLUEPRINT D33) — one set of rules shared by the strength
  meter in the browser and the check on our server, so both always agree.

  A password must be STRONG to be accepted:
    • at least 10 characters
    • a capital letter, a small letter, a number and a symbol (like ! @ # ?)
    • not containing your name or email
    • not found in known data leaks (checked on the server, lib/leaked-password.ts)
*/

export type Strength = "empty" | "weak" | "medium" | "strong";

export interface PasswordCheck {
  key: "length" | "upper" | "lower" | "number" | "symbol" | "personal";
  label: string;
  ok: boolean;
}

export const MIN_LENGTH = 10;

/** The individual rules, ticked off as you type. */
export function passwordChecks(
  password: string,
  personal: string[] = [],
): PasswordCheck[] {
  const lower = password.toLowerCase();
  const personalParts = personal
    .flatMap((p) => p.toLowerCase().split(/[^a-z0-9]+/))
    .filter((p) => p.length >= 3);
  return [
    {
      key: "length",
      label: `At least ${MIN_LENGTH} characters`,
      ok: password.length >= MIN_LENGTH,
    },
    {
      key: "upper",
      label: "A capital letter (A–Z)",
      ok: /[A-Z]/.test(password),
    },
    { key: "lower", label: "A small letter (a–z)", ok: /[a-z]/.test(password) },
    { key: "number", label: "A number (0–9)", ok: /\d/.test(password) },
    {
      key: "symbol",
      label: "A symbol, like ! @ # ? *",
      ok: /[^A-Za-z0-9\s]/.test(password),
    },
    {
      key: "personal",
      label: "Doesn't contain your name or email",
      ok: password.length > 0 && !personalParts.some((p) => lower.includes(p)),
    },
  ];
}

/** Weak / medium / strong. Only "strong" is accepted. */
export function passwordStrength(
  password: string,
  personal: string[] = [],
): Strength {
  if (!password) return "empty";
  const checks = passwordChecks(password, personal);
  if (checks.every((c) => c.ok)) return "strong";
  const variety = checks.filter(
    (c) => ["upper", "lower", "number", "symbol"].includes(c.key) && c.ok,
  ).length;
  if (password.length >= 8 && variety >= 3) return "medium";
  return "weak";
}

/** What's still missing, in one plain sentence (for the server's error message). */
export function missingRules(
  password: string,
  personal: string[] = [],
): string | null {
  const missing = passwordChecks(password, personal).filter(
    // the name/email rule only counts once we know the name and email
    (c) => !c.ok && (c.key !== "personal" || personal.length > 0),
  );
  if (!missing.length) return null;
  return `Please make your password stronger. Still needed: ${missing.map((m) => m.label).join("; ")}.`;
}
