"use client";

import { useState, useTransition } from "react";
import { PackageCheck, X } from "lucide-react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cancelMyOrder, confirmReceived } from "@/lib/actions/order";

/* Buyer buttons on an order (Stage 10c): cancel before dispatch, "I received it" after. */
export function BuyerOrderActions({
  orderId,
  status,
  online,
}: {
  orderId: string;
  status: string;
  online: boolean;
}) {
  const [ask, setAsk] = useState<"cancel" | "received" | null>(null);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();
  const canCancel = status === "placed" || status === "confirmed";
  const canReceive = status === "dispatched";
  if (!canCancel && !canReceive) return null;

  function run(kind: "cancel" | "received") {
    start(async () => {
      const r = kind === "cancel" ? await cancelMyOrder(orderId, reason) : await confirmReceived(orderId);
      setAsk(null);
      if (!r.ok) setMessage(r.message);
    });
  }

  return (
    <div className="grid gap-3">
      {message && <FormMessage>{message}</FormMessage>}
      <div className="flex flex-wrap gap-3">
        {canReceive && (
          <Button variant="primary" onClick={() => setAsk("received")} disabled={pending}>
            <PackageCheck size={17} aria-hidden /> I received it
          </Button>
        )}
        {canCancel && (
          <Button variant="outline" onClick={() => setAsk("cancel")} disabled={pending}>
            <X size={17} aria-hidden /> Cancel this order
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={ask === "cancel"}
        title="Cancel this order?"
        confirmLabel="Yes, cancel it"
        cancelLabel="Keep my order"
        busy={pending}
        onCancel={() => setAsk(null)}
        onConfirm={() => run("cancel")}
      >
        <p>
          The artist will be told and the piece goes back on sale.
          {online ? " Your payment is refunded in full." : ""}
        </p>
        <label className="mt-4 block text-sm font-semibold text-ink">
          Reason (optional)
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value.slice(0, 200))}
            placeholder="e.g. Ordered by mistake"
            className="mt-2 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 font-normal outline-none focus:border-ink/70"
          />
        </label>
      </ConfirmDialog>

      <ConfirmDialog
        open={ask === "received"}
        title="Did your parcel arrive?"
        confirmLabel="Yes, it arrived"
        cancelLabel="Not yet"
        tone="neutral"
        busy={pending}
        onCancel={() => setAsk(null)}
        onConfirm={() => run("received")}
      >
        <p>This marks the order as delivered. Thank you for supporting the artist!</p>
      </ConfirmDialog>
    </div>
  );
}
