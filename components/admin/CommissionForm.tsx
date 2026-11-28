"use client";

import { useActionState, useRef, useState } from "react";
import { updateCommission, type AdminResult } from "@/lib/actions/admin";
import { commissionOn } from "@/lib/commission";
import { formatPKR } from "@/lib/money";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

/*
  Change the commission rate (Stage 9, D39). Shows the effect on a
  Rs 10,000 sale before saving, and asks for confirmation. Applies to new
  sales only: each order keeps the rate it was placed at.
*/
export function CommissionForm({ currentRate }: { currentRate: number }) {
  const [state, action, pending] = useActionState<AdminResult, FormData>(
    updateCommission,
    {},
  );
  const [percent, setPercent] = useState(
    String(Math.round(currentRate * 10000) / 100),
  );
  const [note, setNote] = useState("");
  const [ask, setAsk] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const p = Number(percent);
  const valid = percent !== "" && Number.isFinite(p) && p >= 0 && p <= 30;
  const rate = valid ? p / 100 : currentRate;
  const changed = valid && Math.abs(rate - currentRate) > 1e-9;
  const example = 10000;

  return (
    <form
      ref={form}
      action={action}
      className="max-w-xl rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8"
      onSubmit={(e) => e.preventDefault()}
    >
      <h2 className="font-display text-2xl">Commission</h2>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/65">
        Taken on each completed sale. Shown on the Sell page, in the earnings
        calculator and in the artist upload form. A change applies to new sales
        only.
      </p>

      <label className="mt-6 block">
        <span className="text-sm font-semibold">Rate</span>
        <span className="mt-2 flex h-14 w-40 items-center rounded-[0.5rem] border border-ink/20 px-4 focus-within:border-ink/70">
          <input
            name="percent"
            inputMode="decimal"
            value={percent}
            onChange={(e) =>
              setPercent(
                e.target.value
                  .replace(",", ".")
                  .replace(/[^\d.]/g, "")
                  .slice(0, 5),
              )
            }
            className="w-full bg-transparent font-display text-2xl tabular-nums outline-none"
            aria-describedby="rate-help"
          />
          <span className="text-lg text-ink/50">%</span>
        </span>
        <span
          id="rate-help"
          className={
            valid
              ? "mt-1.5 block text-sm text-ink/55"
              : "mt-1.5 block text-sm text-madder"
          }
        >
          {valid
            ? "Between 0% and 30%. Decimals like 5.5 are fine."
            : "Please enter a number from 0 to 30."}
        </span>
      </label>

      <div className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-[0.5rem] bg-ink/10 text-center text-sm">
        {[
          ["Sale", formatPKR(example)],
          ["Commission", formatPKR(commissionOn(example, rate))],
          ["Artist receives", formatPKR(example - commissionOn(example, rate))],
        ].map(([k, v]) => (
          <div key={k} className="bg-paper-deep px-2 py-3">
            <p className="text-ink/55">{k}</p>
            <p className="mt-0.5 font-display text-lg tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      <label className="mt-5 block">
        <span className="text-sm font-semibold">
          Reason (for the log, optional)
        </span>
        <input
          name="note"
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 300))}
          placeholder="e.g. Launch offer"
          className="mt-2 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-4 text-[0.9375rem] outline-none focus:border-ink/70"
        />
      </label>

      {state.message && (
        <p
          role={state.ok ? "status" : "alert"}
          className={
            state.ok
              ? "mt-4 rounded-[0.5rem] bg-pista/25 px-4 py-3 text-sm"
              : "mt-4 text-sm text-madder"
          }
        >
          {state.message}
        </p>
      )}

      <button
        type="button"
        disabled={!changed || pending}
        onClick={() => setAsk(true)}
        className="mt-6 inline-flex h-12 items-center rounded-full bg-ink px-6 text-sm font-semibold text-paper disabled:opacity-40"
      >
        {pending ? "Saving…" : "Save new rate"}
      </button>

      <ConfirmDialog
        open={ask}
        tone="neutral"
        title={`Change the commission to ${percent}%?`}
        confirmLabel="Yes, change it"
        cancelLabel="Cancel"
        busy={pending}
        onCancel={() => setAsk(false)}
        onConfirm={() => {
          setAsk(false);
          if (form.current) action(new FormData(form.current));
        }}
      >
        <p>
          Every page showing the rate updates straight away. Orders already
          placed keep the rate they were placed at.
        </p>
      </ConfirmDialog>
    </form>
  );
}
