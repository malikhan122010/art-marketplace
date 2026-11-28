"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/* Small shared pieces for the account forms. */

export function Field({
  label,
  error,
  hint,
  type = "text",
  className,
  ...input
}: {
  label: string;
  error?: string;
  hint?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <div className="relative mt-2">
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-12 w-full rounded-[0.5rem] border bg-transparent px-4 text-[0.9375rem] outline-none transition-colors",
            error ? "border-madder" : "border-ink/20 focus:border-ink/70",
            isPassword && "pr-12",
          )}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink/60 hover:text-ink"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-madder">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink/60">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({
  children,
  pendingText,
}: {
  children: React.ReactNode;
  pendingText: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      className="w-full"
      disabled={pending}
      aria-busy={pending}
    >
      {pending ? pendingText : children}
    </Button>
  );
}

export function FormMessage({
  ok,
  children,
}: {
  ok?: boolean;
  children?: React.ReactNode;
}) {
  if (!children) return null;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={cn(
        "rounded-[0.5rem] px-4 py-3 text-sm",
        ok ? "bg-pista/25 text-ink" : "bg-madder/10 text-madder",
      )}
    >
      {children}
    </p>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-4 text-xs font-semibold tracking-[0.14em] text-ink/60 uppercase">
      <span className="h-px flex-1 bg-ink/12" />
      or
      <span className="h-px flex-1 bg-ink/12" />
    </div>
  );
}
