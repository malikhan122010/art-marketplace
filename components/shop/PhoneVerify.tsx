"use client";

import { useEffect, useState, useTransition } from "react";
import { BadgeCheck, FlaskConical, MessageSquare } from "lucide-react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { requestPhoneCode, verifyPhoneCode } from "@/lib/actions/phone";
import { normalisePkPhone } from "@/lib/validation/auth";

/*
  CONFIRM YOUR MOBILE (Stage 12a). Shown at checkout when Cash on Delivery
  is chosen for a number that hasn't been confirmed yet. Once per number.
  Test mode: the code appears in a yellow box instead of an SMS.
*/
export function PhoneVerify({ phone, onVerified }: { phone: string; onVerified: (normalised: string) => void }) {
  const n = normalisePkPhone(phone);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [testCode, setTestCode] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string>();
  const [wait, setWait] = useState(0);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // a different number needs its own code
  const stale = sentTo !== null && sentTo !== n;

  function send() {
    if (!n) return setMessage("Enter a Pakistani mobile number above first, e.g. 0300 1234567.");
    start(async () => {
      const r = await requestPhoneCode(n);
      if (r.verified) return onVerified(n);
      if (!r.ok) return setMessage(r.message);
      setSentTo(n);
      setTestCode(r.testCode ?? null);
      setCode("");
      setMessage(undefined);
      setWait(60);
    });
  }

  function check(e?: React.FormEvent) {
    e?.preventDefault();
    if (!n) return;
    start(async () => {
      const r = await verifyPhoneCode(n, code);
      if (r.verified) onVerified(n);
      else setMessage(r.message);
    });
  }

  return (
    <div className="rounded-[0.625rem] bg-saffron/10 p-4 ring-1 ring-saffron/40">
      <p className="flex items-center gap-2 font-semibold">
        <MessageSquare size={17} aria-hidden /> Confirm your mobile number
      </p>
      <p className="mt-1 text-sm text-ink/70">
        For Cash on Delivery we send a 6-digit code to {n ? <span className="font-semibold tabular-nums">{toLocal(n)}</span> : "your number"} once,
        so the artist knows the order is real.
      </p>

      {sentTo && !stale ? (
        <div className="mt-3 grid gap-3">
          {testCode && (
            <p className="inline-flex flex-wrap items-center gap-2 rounded-[0.5rem] bg-paper px-3 py-2 text-sm ring-1 ring-ink/10">
              <FlaskConical size={14} aria-hidden /> Test mode, no SMS sent. Your code is{" "}
              <span className="font-semibold tracking-[0.2em] tabular-nums">{testCode}</span>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              onKeyDown={(e) => {
                if (e.key === "Enter") check();
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              aria-label="6-digit code"
              className="h-11 w-36 rounded-[0.5rem] border border-ink/20 bg-paper px-3 text-center text-lg tracking-[0.3em] tabular-nums outline-none focus:border-ink/70"
            />
            <Button type="button" onClick={() => check()} disabled={pending || code.length !== 6}>
              {pending ? "Checking…" : "Confirm"}
            </Button>
            <button type="button" onClick={send} disabled={pending || wait > 0} className="text-sm font-semibold text-ink/60 underline underline-offset-4 disabled:no-underline disabled:opacity-50">
              {wait > 0 ? `New code in ${wait}s` : "Send a new code"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <Button type="button" variant="outline" onClick={send} disabled={pending || !n}>
            {pending ? "Sending…" : "Send code"}
          </Button>
        </div>
      )}
      {message && (
        <div className="mt-3">
          <FormMessage>{message}</FormMessage>
        </div>
      )}
    </div>
  );
}

export function PhoneVerified({ phone }: { phone: string }) {
  return (
    <p className="flex items-center gap-1.5 text-sm text-[#3f6b2a]">
      <BadgeCheck size={16} aria-hidden /> {toLocal(phone)} is confirmed.
    </p>
  );
}

function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}
