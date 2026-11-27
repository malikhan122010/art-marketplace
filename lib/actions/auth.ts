"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { isLeakedPassword } from "@/lib/leaked-password";
import { missingRules } from "@/lib/password";
import { createClient } from "@/lib/supabase/server";
import {
  fieldErrors,
  logInSchema,
  newPasswordSchema,
  profileSchema,
  resetRequestSchema,
  signUpSchema,
  type FormState,
} from "@/lib/validation/auth";

/*
  ACCOUNT ACTIONS (run on our server when a form is sent).
  Every input is checked with the rules in lib/validation/auth.ts first.
  Messages never reveal whether an email address has an account.
*/

/** This site's address, for links in emails (Supabase only allows addresses on its approved list). */
async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "");

const LEAKED =
  "This password has appeared in a data leak, so it isn't safe to use. Please choose a different one.";

export async function signUp(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const values = {
    fullName: text(fd, "fullName"),
    email: text(fd, "email"),
    phone: text(fd, "phone"),
  };
  const parsed = signUpSchema.safeParse({
    ...values,
    password: text(fd, "password"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  if (await isLeakedPassword(parsed.data.password))
    return { errors: { password: LEAKED }, values };

  const next = safeNext(fd.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName, phone: parsed.data.phone },
      emailRedirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) {
    const weak = /password/i.test(error.message);
    return {
      errors: weak
        ? { password: "Please choose a stronger password." }
        : undefined,
      message: weak
        ? undefined
        : "We couldn't create your account just now. Please try again in a moment.",
      values,
    };
  }
  // Email confirmation on: no session yet, they need to click the link we sent.
  if (!data.session) {
    return {
      ok: true,
      message: `Almost there! We've sent a confirmation link to ${parsed.data.email}. Open it on this device to finish creating your account.`,
    };
  }
  redirect(next);
}

export async function logIn(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const values = { email: text(fd, "email") };
  const parsed = logInSchema.safeParse({
    ...values,
    password: text(fd, "password"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    const unconfirmed = /confirm/i.test(error.message);
    return {
      message: unconfirmed
        ? "Please confirm your email first: open the link we sent when you signed up."
        : "That email and password don't match. Please check and try again.",
      values,
    };
  }
  redirect(safeNext(fd.get("next")));
}

export async function requestPasswordReset(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const values = { email: text(fd, "email") };
  const parsed = resetRequestSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/reset-password`,
  });
  // Same answer whether or not the address has an account (keeps accounts private).
  return {
    ok: true,
    message: `If ${parsed.data.email} has an account, a link to choose a new password is on its way. Check your inbox (and spam folder).`,
  };
}

export async function setNewPassword(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({
    password: text(fd, "password"),
    confirm: text(fd, "confirm"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user)
    return {
      message: "This reset link has expired. Please ask for a new one.",
    };
  const personal = [
    String(data.user.user_metadata?.full_name ?? ""),
    data.user.email ?? "",
  ];
  if (missingRules(parsed.data.password, personal))
    return {
      errors: {
        password: "Please don't use your name or email in your password.",
      },
    };
  if (await isLeakedPassword(parsed.data.password))
    return { errors: { password: LEAKED } };
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    return /different|same/i.test(error.message)
      ? {
          errors: {
            password: "Please choose a password you haven't used before.",
          },
        }
      : { message: "We couldn't save your new password. Please try again." };
  }
  redirect("/account?updated=password");
}

export async function updateProfile(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const values = { fullName: text(fd, "fullName"), phone: text(fd, "phone") };
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  const supabase = await createClient();
  // The database rules only let people change their OWN name and phone.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", user.id);
  if (error)
    return {
      message: "We couldn't save your details. Please try again.",
      values,
    };
  return {
    ok: true,
    message: "Saved.",
    values: { fullName: parsed.data.fullName, phone: parsed.data.phone },
  };
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
