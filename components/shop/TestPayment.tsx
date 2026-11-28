"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, FlaskConical } from "lucide-react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { testPay } from "@/lib/actions/order";
import { formatPKR } from "@/lib/money";

/*
  PRETEND ONLINE PAYMENT (D40). Stands in for the real payment page until a
  payment company is connected (Stage 13). "Pay" marks the order paid;
  "Simulate a failed payment" cancels it and puts the pieces back on sale.
*/
export function TestPayment({
  checkoutId,
  total,
  expiresAt,
}: {
  checkoutId: string;
  total: number;
  expiresAt: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string>();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) return;
    const end = new Date(expiresAt).getTime();
    const tick = () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  function pay(success: boolean) {
    start(async () => {
      const r = await testPay(checkoutId, success);
      if (r.status === "error") setMessage(r.message);
      else router.refresh();
    });
  }

  return (
    <div className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-saffron/20 px-3 py-1 text-xs font-semibold">
        <FlaskConical size={13} aria-hidden /> Test payment — no real money moves
      </p>
      <h2 className="mt-4 flex items-center gap-2 font-display text-2xl">
        <CreditCard size={22} aria-hidden /> Pay {formatPKR(total)}
      </h2>
      <p className="mt-2 text-sm text-ink/65">
        When the site goes live this step will open the payment company&rsquo;s secure page.
        {left !== null && (
          <>
            {" "}Time left to pay:{" "}
            <span className="font-semibold tabular-nums">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          </>
        )}
      </p>
      {message && <div className="mt-4"><FormMessage>{message}</FormMessage></div>}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="accent" size="lg" disabled={pending || left === 0} onClick={() => pay(true)} aria-busy={pending}>
          {pending ? "Processing…" : `Pay ${formatPKR(total)} (test)`}
        </Button>
        <Button variant="outline" size="lg" disabled={pending} onClick={() => pay(false)}>
          Simulate a failed payment
        </Button>
      </div>
      {left === 0 && (
        <p className="mt-3 text-sm text-ink/60">
          Time ran out. <button type="button" className="font-semibold underline" onClick={() => pay(false)}>Update this page</button>
        </p>
      )}
    </div>
  );
}
