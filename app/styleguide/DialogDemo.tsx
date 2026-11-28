"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

/* Styleguide demo of the confirmation dialog (used for Reject in /admin). */
export function DialogDemo() {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState("");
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
          setResult("Confirmed");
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
        <p className="mt-3 text-sm text-ink/60">
          Tip: add a short note first so they know why.
        </p>
      </ConfirmDialog>
    </div>
  );
}
