import "server-only";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/*
  WHO IS LOGGED IN (server side). Every page or action that shows private
  information or changes data asks here first. The database rules (RLS) check
  again on every query, so a mistake in one layer can't expose data.

  These read the login cookie, so on a page they must sit inside <Suspense>.
*/

export type Role = "customer" | "artist" | "admin";

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  phoneVerified: boolean;
  role: Role;
  /** signed in with Google (no password of their own) */
  viaGoogle: boolean;
}

/** The logged-in person, or null. Verified with Supabase, not just read from the cookie. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, phone_verified, role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    email: user.email ?? "",
    fullName:
      profile?.full_name ??
      (user.user_metadata?.full_name as string | undefined) ??
      null,
    phone: profile?.phone ?? null,
    phoneVerified: profile?.phone_verified ?? false,
    role: (profile?.role as Role | undefined) ?? "customer",
    viaGoogle:
      (user.app_metadata?.providers as string[] | undefined)?.includes(
        "google",
      ) ?? user.app_metadata?.provider === "google",
  };
}

/** For pages that need a login: sends visitors to the login page, then back here. */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/** For admin pages. Non-admins get a plain "not found", so the page's existence isn't revealed. */
export async function requireAdmin(returnTo: string): Promise<CurrentUser> {
  const user = await requireUser(returnTo);
  if (user.role !== "admin") notFound();
  return user;
}

/** Only allow returning to a page on this site (never another website). */
export function safeNext(next: unknown, fallback = "/account"): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\"))
    return fallback;
  return next.slice(0, 300);
}
