"use client";

/*
  "IS SOMEONE LOGGED IN?" — WITHOUT LOADING SUPABASE (speed, Stage 13 follow-up).

  The full Supabase browser library is large (~250 KB before compression).
  Most visitors aren't logged in, so the header shouldn't download it just to
  decide between a person icon and an initial. Supabase keeps the session in
  a cookie named sb-<project>-auth-token (sometimes split into .0, .1 …);
  reading that cookie tells us enough for display purposes.

  This is ONLY a display hint. Anything that matters (orders, account pages,
  admin) is checked on the server, which verifies the session properly.
*/

function cookiePrefix(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return null;
  try {
    const ref = new URL(url).hostname.split(".")[0];
    return `sb-${ref}-auth-token`;
  } catch {
    return null;
  }
}

function readCookies(): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of document.cookie.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    out.set(part.slice(0, i).trim(), part.slice(i + 1).trim());
  }
  return out;
}

/** True if a Supabase session cookie is present (the visitor is probably logged in). */
export function hasSessionCookie(): boolean {
  if (typeof document === "undefined") return false;
  const prefix = cookiePrefix();
  if (!prefix) return false;
  for (const name of readCookies().keys()) if (name === prefix || name.startsWith(`${prefix}.`)) return true;
  return false;
}

/** Best-effort name or email from the session cookie, for the header initial. */
export function sessionDisplayName(): string | null {
  if (typeof document === "undefined") return null;
  const prefix = cookiePrefix();
  if (!prefix) return null;
  const jar = readCookies();
  let raw = jar.get(prefix) ?? "";
  if (!raw) {
    for (let i = 0; jar.has(`${prefix}.${i}`); i++) raw += jar.get(`${prefix}.${i}`);
  }
  if (!raw) return null;
  try {
    let v = decodeURIComponent(raw);
    if (v.startsWith("base64-")) {
      const b64 = v.slice(7).replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
      v = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    }
    const session = JSON.parse(v) as { user?: { email?: string; user_metadata?: Record<string, unknown> } };
    const meta = session.user?.user_metadata ?? {};
    return (meta.full_name as string) ?? (meta.name as string) ?? session.user?.email ?? "•";
  } catch {
    return "•"; // logged in, but the cookie format is unfamiliar: show a neutral dot
  }
}
