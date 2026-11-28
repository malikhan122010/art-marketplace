"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

/* Styleguide demo of the confirmation dialog (used for Reject in /admin). */
export function DialogDemo() {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState("");
  const [note, setNote] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center rounded-full border border-madder/50 px-6 text-sm font-semibold text-madder"
      >
        Reject (demo)
      </button>
      {result && <span className="text-sm text-ink/60">{result}</span>}
      <ConfirmDialog
        open={open}
        title="Reject “Ayesha Rahman Studio”?"
        confirmLabel="Yes, reject"
        cancelLabel="Keep reviewing"
        onCancel={() => {
          setOpen(false);
          setResult("Cancelled");
        }}
        onConfirm={() => {
          setOpen(false);
          setResult(note ? `Confirmed: ${note}` : "Confirmed");
        }}
      >
        <p>
          Ayesha Rahman will see{" "}
          <strong className="font-semibold text-ink">
            “Not approved this time”
          </strong>{" "}
          on their dashboard. This can&rsquo;t be undone, and they won&rsquo;t
          be able to apply again with this shop.
        </p>
        <label className="mt-4 block">
          <span className="text-sm font-semibold text-ink">Reason (they see it)</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 300))}
            rows={2}
            placeholder="e.g. The portfolio photos show printed copies"
            className="mt-2 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-3 py-2 text-sm text-ink outline-none focus:border-ink/60"
          />
        </label>
      </ConfirmDialog>
    </div>
  );
}
