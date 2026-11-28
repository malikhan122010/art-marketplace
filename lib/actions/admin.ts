"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getDueVerificationFiles } from "@/lib/data/admin-review";
import { LISTING_REASON_KEYS } from "@/lib/listing-reasons";
import { REVIEW_REASON_KEYS } from "@/lib/review-reasons";
import { createClient } from "@/lib/supabase/server";

/*
  ADMIN ACTIONS (Stage 8d). Each one checks the person is an admin here, and
  the database function checks again before changing anything. Approvals
  refresh the public gallery straight away (cache tag "catalog").
*/

export interface AdminResult {
  ok?: boolean;
  message?: string;
}

const uuid = z.string().uuid();

export async function setPhoneConfirmed(
  artistId: string,
  confirmed: boolean,
): Promise<AdminResult> {
  await requireAdmin("/admin");
  if (!uuid.safeParse(artistId).success)
    return { message: "Unknown application." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_phone_confirmed", {
    p_artist: artistId,
    p_confirmed: !!confirmed,
  });
  if (error) return { message: "Couldn't save that. Please try again." };
  refresh();
  return { ok: true };
}

const decisionSchema = z.object({
  artistId: uuid,
  decision: z.enum(["approve", "changes", "reject"]),
  reasons: z.array(z.enum(REVIEW_REASON_KEYS)).max(8).default([]),
  note: z
    .string()
    .trim()
    .max(1000, "Please keep the note under 1,000 characters.")
    .default(""),
});

export async function decideArtist(
  _prev: AdminResult,
  fd: FormData,
): Promise<AdminResult> {
  await requireAdmin("/admin");
  const parsed = decisionSchema.safeParse({
    artistId: fd.get("artistId"),
    decision: fd.get("decision"),
    note: fd.get("note") ?? "",
    reasons: fd.getAll("reasons").map(String),
  });
  if (!parsed.success)
    return {
      message: parsed.error.issues[0]?.message ?? "Please check the form.",
    };
  const { artistId, decision, note, reasons } = parsed.data;
  if (decision === "changes" && !reasons.length && note.length < 5)
    return { message: "Please tick at least one reason (or write a note)." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_decide_artist", {
    p_artist: artistId,
    p_decision: decision,
    p_note: note,
    p_reasons: decision === "approve" ? [] : reasons,
  });
  if (error) {
    const known: Record<string, string> = {
      AP010: "This application has already been decided.",
      AP012: "Please tick at least one reason (or write a note).",
      AP013: "You ticked “Something else”: please explain it in the note.",
    };
    return {
      message:
        known[error.code] ?? "Couldn't save the decision. Please try again.",
    };
  }
  if (decision === "approve") updateTag("catalog"); // the new artist appears in the gallery
  refresh();
  return {
    ok: true,
    message:
      decision === "approve"
        ? "Approved. The artist can now set up their shop."
        : decision === "changes"
          ? "Sent back. The artist will see your reasons and can re-apply."
          : "Rejected permanently.",
  };
}

/** Deletes CNIC + selfie files whose 30 days are up (D7). */
export async function purgeDueVerificationFiles(): Promise<AdminResult> {
  await requireAdmin("/admin");
  const due = await getDueVerificationFiles();
  if (!due.length) return { ok: true, message: "Nothing to delete." };
  const supabase = await createClient();
  let done = 0;
  for (const v of due) {
    const { error } = await supabase.storage
      .from("verification")
      .remove([v.cnic_front, v.cnic_back, v.selfie]);
    if (error) continue;
    const { error: markError } = await supabase.rpc(
      "admin_mark_files_deleted",
      { p_artist: v.artist_id },
    );
    if (!markError) done++;
  }
  refresh();
  return {
    ok: done === due.length,
    message: `Deleted ID files for ${done} of ${due.length} application(s).`,
  };
}

const listingSchema = z.object({
  artworkId: uuid,
  decision: z.enum(["approve", "changes", "reject"]),
  note: z
    .string()
    .trim()
    .max(1000, "Please keep the note under 1,000 characters.")
    .default(""),
  reasons: z.array(z.enum(LISTING_REASON_KEYS)).max(7).default([]),
});

export async function decideArtwork(
  _prev: AdminResult,
  fd: FormData,
): Promise<AdminResult> {
  await requireAdmin("/admin");
  const parsed = listingSchema.safeParse({
    artworkId: fd.get("artworkId"),
    decision: fd.get("decision"),
    note: fd.get("note") ?? "",
    reasons: fd.getAll("reasons").map(String),
  });
  if (!parsed.success)
    return {
      message: parsed.error.issues[0]?.message ?? "Please check the form.",
    };
  const { artworkId, decision, note, reasons } = parsed.data;
  if (decision === "changes" && !reasons.length && note.length < 5)
    return { message: "Please tick at least one reason (or write a note)." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_decide_artwork", {
    p_artwork: artworkId,
    p_decision: decision,
    p_note: note,
    p_reasons: decision === "approve" ? [] : reasons,
  });
  if (error) {
    const known: Record<string, string> = {
      AP010: "This listing has already been decided.",
      AP012: "Please tick at least one reason (or write a note).",
      AP013: "You ticked “Something else”: please explain it in the note.",
    };
    return {
      message:
        known[error.code] ?? "Couldn't save the decision. Please try again.",
    };
  }
  if (decision === "approve") updateTag("catalog"); // it appears in the gallery
  refresh();
  return {
    ok: true,
    message:
      decision === "approve"
        ? "Approved. It's now live in the gallery."
        : decision === "changes"
          ? "Sent back. The artist will see your reasons and can resend it."
          : "Marked as not allowed.",
  };
}

/* ---------- Stage 9: settings, shops, curation ---------- */

const rateSchema = z.object({
  percent: z.coerce
    .number({ error: "Please enter a number." })
    .min(0, "It can't be below 0%.")
    .max(30, "Please keep it at 30% or less."),
  note: z.string().trim().max(300).default(""),
});

/** Change the commission (applies to future sales; each order keeps its own rate). */
export async function updateCommission(
  _prev: AdminResult,
  fd: FormData,
): Promise<AdminResult> {
  await requireAdmin("/admin/settings");
  const parsed = rateSchema.safeParse({
    percent: fd.get("percent"),
    note: fd.get("note") ?? "",
  });
  if (!parsed.success)
    return {
      message: parsed.error.issues[0]?.message ?? "Please check the number.",
    };
  const rate = Math.round(parsed.data.percent * 100) / 10000; // 5.5 → 0.055
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_commission", {
    p_rate: rate,
    p_note: parsed.data.note,
  });
  if (error)
    return {
      message:
        error.code === "22023"
          ? error.message
          : "Couldn't save the commission. Please try again.",
    };
  updateTag("settings"); // every page showing the rate updates
  refresh();
  return {
    ok: true,
    message: `Commission is now ${parsed.data.percent}%. It applies to new sales.`,
  };
}

/** Pause (suspend) or restore a shop. */
export async function setShopStatus(
  artistId: string,
  status: "approved" | "suspended",
  note: string,
): Promise<AdminResult> {
  await requireAdmin("/admin/artists");
  if (!uuid.safeParse(artistId).success) return { message: "Unknown shop." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_shop_status", {
    p_artist: artistId,
    p_status: status,
    p_note: String(note ?? "").slice(0, 500),
  });
  if (error) {
    const known: Record<string, string> = {
      AP020: "This shop can't be changed that way.",
      AP021: "Please write a short reason for pausing the shop.",
    };
    return { message: known[error.code] ?? "Couldn't save. Please try again." };
  }
  updateTag("catalog"); // the shop and its artworks appear or disappear
  refresh();
  return {
    ok: true,
    message: status === "suspended" ? "Shop paused." : "Shop restored.",
  };
}

/** Homepage positions: Featured 1–3 and Trending 1–3 (or none). */
export async function setCuration(
  artworkId: string,
  featured: number | null,
  trending: number | null,
): Promise<AdminResult> {
  await requireAdmin("/admin/artworks");
  if (!uuid.safeParse(artworkId).success)
    return { message: "Unknown artwork." };
  const pos = (n: number | null) =>
    n === null || [1, 2, 3].includes(n) ? n : null;
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_curation", {
    p_artwork: artworkId,
    p_featured: pos(featured),
    p_trending: pos(trending),
  });
  if (error)
    return {
      message:
        error.code === "AP022"
          ? "Only live artworks can be featured."
          : "Couldn't save. Please try again.",
    };
  updateTag("catalog");
  refresh();
  return { ok: true };
}

/** Take a live artwork down; the artist sees the note and can fix and resend. */
export async function takeDownArtwork(
  artworkId: string,
  note: string,
): Promise<AdminResult> {
  await requireAdmin("/admin/artworks");
  if (!uuid.safeParse(artworkId).success)
    return { message: "Unknown artwork." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_take_down_artwork", {
    p_artwork: artworkId,
    p_note: String(note ?? "").slice(0, 1000),
  });
  if (error) {
    return {
      message:
        error.code === "AP021"
          ? "Please write a short reason (the artist will see it)."
          : "Couldn't take it down. Please try again.",
    };
  }
  updateTag("catalog");
  refresh();
  return { ok: true, message: "Taken down. The artist can see your note." };
}
