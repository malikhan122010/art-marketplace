"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/cn";

/*
  ConfirmDialog — our own "Are you sure?" box, instead of the browser's plain
  pop-up. Calm paper card in the gallery style, centred over a soft dark veil.
  - The safe choice ("Cancel") is focused first, so a stray Enter never
    confirms something serious.
  - Escape or clicking the veil cancels; Tab stays inside the box.
  - Rendered into <body> so animated page sections can't trap it.
*/

const noopSubscribe = () => () => {};

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "neutral";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const inBrowser = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const titleId = useId();
  const bodyId = useId();
  const box = useRef<HTMLDivElement>(null);
  const cancelBtn = useRef<HTMLButtonElement>(null);
  // Keep the latest onCancel without restarting the dialog. Pages pass a new
  // function on every render (e.g. each keystroke in a reason box); if the
  // setup below depended on it, it would re-run and pull the cursor away.
  const cancelRef = useRef(onCancel);
  useEffect(() => {
    cancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    // a reason box gets the cursor first; otherwise the safe "Cancel" button
    const t = window.setTimeout(() => {
      const field = box.current?.querySelector<HTMLElement>("textarea, input:not([type=hidden])");
      (field ?? cancelBtn.current)?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancelRef.current();
      if (e.key !== "Tab" || !box.current) return;
      const items = [
        ...box.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled])",
        ),
      ];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [open]);

  if (!inBrowser) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] grid place-items-center p-5">
          <motion.div
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={busy ? undefined : onCancel}
          />
          <motion.div
            ref={box}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={children ? bodyId : undefined}
            className="texture-grain relative w-full max-w-md rounded-[1rem] bg-paper p-7 text-ink shadow-[0_40px_80px_-30px_rgb(22_19_15/0.6)] ring-1 ring-ink/10 sm:p-8"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-12 place-items-center rounded-full",
                tone === "danger"
                  ? "bg-madder/10 text-madder"
                  : "bg-ink/[0.06] text-ink",
              )}
            >
              <AlertTriangle size={22} strokeWidth={1.8} />
            </span>
            <h2
              id={titleId}
              className="mt-5 font-display text-[1.75rem] leading-tight text-balance"
            >
              {title}
            </h2>
            {children && (
              <div
                id={bodyId}
                className="mt-3 text-[0.9375rem] leading-relaxed text-ink/70"
              >
                {children}
              </div>
            )}
            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                ref={cancelBtn}
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="inline-flex h-12 items-center justify-center rounded-full border border-ink/20 px-6 text-sm font-semibold transition-colors hover:border-ink/60 disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                aria-busy={busy}
                className={cn(
                  "inline-flex h-12 items-center justify-center rounded-full px-6 text-sm font-semibold transition-opacity disabled:opacity-60",
                  tone === "danger"
                    ? "bg-madder text-paper hover:opacity-90"
                    : "bg-ink text-paper hover:opacity-90",
                )}
              >
                {busy ? "Working…" : confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
