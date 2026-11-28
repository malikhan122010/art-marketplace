import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { getProvider } from "@/lib/payments";
import { createServiceClient } from "@/lib/supabase/service";

/*
  POST /api/payments/webhook/<provider>   (Stage 12c)

  Where a payment company tells us "paid" or "failed". Nothing here trusts
  the browser:
    1. the provider checks the message's signature (unknown or bad → 401);
    2. only then our server, using the secret key, runs
       confirm_online_payment, which checks the amount, records the message
       once (repeats change nothing) and settles the order or deposit.
  Answers 200 for anything we've handled (so the company stops retrying).
*/
export async function POST(request: NextRequest, ctx: RouteContext<"/api/payments/webhook/[provider]">) {
  const { provider: name } = await ctx.params;
  const provider = getProvider(name);
  if (!provider) return Response.json({ error: "unknown provider" }, { status: 404 });

  const raw = await request.text();
  if (raw.length > 20_000) return Response.json({ error: "too large" }, { status: 413 });

  const message = await provider.readMessage(raw, request.headers);
  if (!message) return Response.json({ error: "invalid signature or message" }, { status: 401 });

  const db = createServiceClient();
  if (!db) return Response.json({ error: "payments not configured" }, { status: 503 });

  const { data, error } = await db.rpc("confirm_online_payment", {
    p_kind: message.kind,
    p_target: message.targetId,
    p_provider: provider.name,
    p_ref: message.reference,
    p_amount: message.amount,
    p_success: message.success,
  });
  if (error) {
    // unknown order etc.: tell the company it's handled so it doesn't retry forever
    if (error.code === "P0002" || error.code === "22023") return Response.json({ result: "not_found" });
    return Response.json({ error: "temporary problem" }, { status: 500 });
  }
  // a failed payment puts pieces back on sale
  if (data === "failed") revalidateTag("catalog", "max");
  return Response.json({ result: data });
}
