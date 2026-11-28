"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/*
  PROBLEM REPORT ACTIONS (Stage 11d, D10). The database functions check who
  may do what at each step; these tidy the input and explain errors.
*/

export interface IssueResult {
  ok?: boolean;
  message?: string;
}

const UUID = /^[0-9a-f-]{36}$/i;
const KNOWN = ["IS001", "IS002", "IS003", "IS010", "22023", "P0002", "42501"];

function explain(error: { code?: string; message: string }) {
  return KNOWN.includes(error.code ?? "") ? error.message : "That didn't work just now. Please try again in a moment.";
}

async function call(fn: string, args: Record<string, unknown>): Promise<IssueResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) return { message: explain(error) };
  refresh();
  return { ok: true };
}

const reportSchema = z.object({
  orderId: z.string().regex(UUID),
  reason: z.enum(["damaged", "not_as_described"], { error: "Please choose what went wrong." }),
  details: z.string().trim().min(20, "Please describe the problem (at least 20 characters).").max(1500),
  photos: z.array(z.string().max(300)).min(1, "Please add at least one photo showing the problem.").max(4),
});

export async function reportIssue(input: unknown): Promise<IssueResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Please check the report." };
  const d = parsed.data;
  return call("report_order_issue", { p_order: d.orderId, p_reason: d.reason, p_details: d.details, p_photos: d.photos });
}

export async function respondIssue(issueId: string, agree: boolean, note: string): Promise<IssueResult> {
  if (!UUID.test(issueId)) return { message: "Report not found." };
  return call("artist_respond_issue", { p_issue: issueId, p_agree: !!agree, p_note: String(note ?? "").slice(0, 1000) || null });
}

export async function decideIssue(issueId: string, decision: "refund" | "reject", note: string): Promise<IssueResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { message: "Admins only." };
  if (!UUID.test(issueId) || !["refund", "reject"].includes(decision)) return { message: "Report not found." };
  return call("admin_decide_issue", { p_issue: issueId, p_decision: decision, p_note: String(note ?? "").slice(0, 1000) || null });
}

export async function buyerIssueAction(issueId: string, action: "returned" | "withdraw", courier = "", tracking = ""): Promise<IssueResult> {
  if (!UUID.test(issueId) || !["returned", "withdraw"].includes(action)) return { message: "Report not found." };
  return call("buyer_issue_action", {
    p_issue: issueId,
    p_action: action,
    p_courier: String(courier).slice(0, 60) || null,
    p_tracking: String(tracking).slice(0, 80) || null,
  });
}

export async function confirmIssueReturn(issueId: string): Promise<IssueResult> {
  if (!UUID.test(issueId)) return { message: "Report not found." };
  return call("confirm_issue_return", { p_issue: issueId });
}
