"use client";

import { useState, useTransition } from "react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { updateCodLimit, updatePaymentDetails } from "@/lib/actions/commission";
import { formatPKR } from "@/lib/money";

/* Admin → Settings (Stage 10d): Cash on Delivery limit and where artists pay commission. */

export function CodLimitForm({ current }: { current: number }) {
  const [value, setValue] = useState(String(current));
  const [result, setResult] = useState<{ ok?: boolean; message?: string }>({});
  const [pending, start] = useTransition();
  const n = Number(value);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setResult(await updateCodLimit(value)));
      }}
      className="max-w-xl rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8"
    >
      <h2 className="font-display text-2xl">Cash on Delivery limit</h2>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/65">
        The most a courier collects for one artist&rsquo;s parcel. Larger parcels must be paid online.
      </p>
      <label className="mt-6 block">
        <span className="text-sm font-semibold">Limit per parcel</span>
        <span className="mt-2 flex h-14 w-56 items-center gap-2 rounded-[0.5rem] border border-ink/20 px-4 focus-within:border-ink/70">
          <span className="text-lg text-ink/50">Rs</span>
          <input
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
            className="w-full bg-transparent font-display text-2xl tabular-nums outline-none"
          />
        </span>
        <span className="mt-1.5 block text-sm text-ink/55">
          {n >= 1000 && n <= 500000 ? `Parcels up to ${formatPKR(n)} can be paid in cash.` : "Between Rs 1,000 and Rs 500,000."}
        </span>
      </label>
      {result.message && (
        <div className="mt-4">
          <FormMessage ok={result.ok}>{result.message}</FormMessage>
        </div>
      )}
      <div className="mt-6">
        <Button type="submit" disabled={pending || n === current}>
          {pending ? "Saving…" : "Save limit"}
        </Button>
      </div>
    </form>
  );
}

export function PaymentDetailsForm({
  initial,
}: {
  initial: { easypaisaNumber: string; easypaisaName: string; linkUrl: string; linkLabel: string };
}) {
  const [d, setD] = useState(initial);
  const [result, setResult] = useState<{ ok?: boolean; message?: string }>({});
  const [pending, start] = useTransition();
  const set = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement>) => setD((x) => ({ ...x, [k]: e.target.value }));
  const input = "mt-2 h-12 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-4 text-[0.9375rem] outline-none focus:border-ink/70";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setResult(await updatePaymentDetails(d)));
      }}
      className="max-w-xl rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8"
    >
      <h2 className="font-display text-2xl">Where artists pay commission</h2>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/65">
        Shown only to approved artists on their Earnings page. Leave a part empty to hide it.
      </p>
      <fieldset className="mt-6 grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold tracking-wide text-ink/50 uppercase">Easypaisa</legend>
        <label className="block text-sm font-semibold">
          Mobile number
          <input value={d.easypaisaNumber} onChange={set("easypaisaNumber")} inputMode="tel" placeholder="0345 1234567" maxLength={16} className={input} />
        </label>
        <label className="block text-sm font-semibold">
          Account name
          <input value={d.easypaisaName} onChange={set("easypaisaName")} placeholder="Name on the account" maxLength={80} className={input} />
        </label>
      </fieldset>
      <fieldset className="mt-6 grid gap-4">
        <legend className="mb-2 text-sm font-semibold tracking-wide text-ink/50 uppercase">Online payment link</legend>
        <label className="block text-sm font-semibold">
          Link
          <input value={d.linkUrl} onChange={set("linkUrl")} inputMode="url" placeholder="https://… (e.g. a Lemon Squeezy checkout link)" maxLength={300} className={input} />
        </label>
        <label className="block text-sm font-semibold">
          Button text
          <input value={d.linkLabel} onChange={set("linkLabel")} placeholder="e.g. Pay by card" maxLength={60} className={input} />
        </label>
      </fieldset>
      {result.message && (
        <div className="mt-4">
          <FormMessage ok={result.ok}>{result.message}</FormMessage>
        </div>
      )}
      <div className="mt-6">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save payment details"}
        </Button>
      </div>
    </form>
  );
}
