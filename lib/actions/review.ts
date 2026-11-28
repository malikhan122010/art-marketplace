"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/*
  REVIEWS (Stage 11b, D51). The database functions check every rule again
  (delivered order, the buyer's own piece, own photo, reply once, admin only).
  Reviews live in the gallery catalogue, so it's refreshed after changes.
*/

export interface ReviewResult {
  ok?: boolean;
  message?: string;
}

const UUID = /^[0-9a-f-]{36}$/i;

function explain(error: { code?: string; message: string }) {
  return ["RV001", "RV002", "RV003", "22023", "P0002", "42501"].includes(error.code ?? "")
    ? error.message
    : "That didn't work just now. Please try again in a moment.";
}

const reviewSchema = z.object({
  orderId: z.string().regex(UUID),
  artworkId: z.string().regex(UUID),
  rating: z.number().int().min(1, "Please choose 1 to 5 stars.").max(5),
  text: z
    .string()
    .trim()
    .min(10, "Please write at least a sentence (10 characters).")
    .max(1000, "Please keep it under 1,000 characters."),
  photoPath: z.string().max(300).optional().or(z.literal("")),
  removePhoto: z.boolean().default(false),
});

export async function submitReview(input: unknown): Promise<ReviewResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Please check your review." };
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_review", {
    p_order: d.orderId,
    p_artwork: d.artworkId,
    p_rating: d.rating,
    p_body: d.text,
    p_photo_path: d.photoPath || null,
    p_remove_photo: d.removePhoto,
  });
  if (error) return { message: explain(error) };
  updateTag("catalog");
  refresh();
  return { ok: true };
}

export async function replyToReview(reviewId: string, reply: string): Promise<ReviewResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  if (!UUID.test(reviewId)) return { message: "Review not found." };
  const text = String(reply ?? "").trim();
  if (text.length < 2 || text.length > 600) return { message: "Please write a reply of up to 600 characters." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("reply_to_review", { p_review: reviewId, p_reply: text });
  if (error) return { message: explain(error) };
  updateTag("catalog");
  refresh();
  return { ok: true };
}

export async function setReviewVisibility(reviewId: string, visible: boolean, reason: string): Promise<ReviewResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { message: "Admins only." };
  if (!UUID.test(reviewId)) return { message: "Review not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_review_visibility", {
    p_review: reviewId,
    p_visible: !!visible,
    p_reason: String(reason ?? "").slice(0, 300) || null,
  });
  if (error) return { message: explain(error) };
  updateTag("catalog");
  refresh();
  return { ok: true };
}
