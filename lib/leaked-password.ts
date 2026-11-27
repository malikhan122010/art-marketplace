import "server-only";
import { createHash } from "node:crypto";

/*
  LEAKED-PASSWORD CHECK (BLUEPRINT D33), using the free "Have I Been Pwned"
  Pwned Passwords service, privately ("k-anonymity"):
    1. We scramble the password into a SHA-1 code on OUR server.
    2. Only the first 5 characters of that code are sent.
    3. The service answers with every leaked code starting with those 5
       characters (hundreds of them, padded with decoys); we look for ours
       here. The password itself, and even its full code, never leave us.
  If the service can't be reached in time, we don't block the person (our
  strong-password rules still apply).
*/
export async function isLeakedPassword(password: string): Promise<boolean> {
  const hash = createHash("sha1")
    .update(password, "utf8")
    .digest("hex")
    .toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: {
        "Add-Padding": "true",
        "User-Agent": "art-marketplace-password-check",
      },
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!res.ok) return false;
    const body = await res.text();
    return body.split("\n").some((line) => {
      const [s, count] = line.trim().split(":");
      return s === suffix && Number(count) > 0;
    });
  } catch {
    return false;
  }
}
