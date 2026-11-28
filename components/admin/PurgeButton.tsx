"use client";

import { useState, useTransition } from "react";
import { purgeDueVerificationFiles } from "@/lib/actions/admin";

/* Deletes CNIC + selfie files whose 30 days are up (D7). */
export function PurgeButton({ count }: { count: number }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          start(async () =>
            setMsg((await purgeDueVerificationFiles()).message ?? null),
          )
        }
        className="inline-flex h-10 items-center rounded-full border border-ink/25 px-5 text-sm font-semibold hover:border-ink/60 disabled:opacity-50"
      >
        {busy ? "Deleting…" : `Delete expired ID files (${count})`}
      </button>
      {msg && (
        <span role="status" className="text-sm text-ink/70">
          {msg}
        </span>
      )}
    </div>
  );
}
