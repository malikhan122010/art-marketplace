"use client";

import { useState } from "react";
import { Check, Circle } from "lucide-react";
import {
  passwordChecks,
  passwordStrength,
  type Strength,
} from "@/lib/password";
import { cn } from "@/lib/cn";
import { Field } from "./FormBits";

/*
  Password box with a live strength meter (D33): three bars that fill as the
  password gets stronger (weak = red, medium = saffron, strong = green), the
  word "Weak / Medium / Strong", and a checklist of what's still missing.
  Only "Strong" is accepted; the server checks the same rules again, plus
  known data leaks.
*/

const LOOK: Record<
  Exclude<Strength, "empty">,
  { label: string; bars: number; color: string; text: string }
> = {
  weak: { label: "Weak", bars: 1, color: "bg-madder", text: "text-madder" },
  medium: {
    label: "Medium: almost there",
    bars: 2,
    color: "bg-saffron",
    text: "text-[#9a6412]",
  },
  strong: {
    label: "Strong",
    bars: 3,
    color: "bg-pista",
    text: "text-[#3f6b2a]",
  },
};

export function PasswordWithMeter({
  label,
  name,
  error,
}: {
  label: string;
  name: string;
  error?: string;
}) {
  const [value, setValue] = useState("");
  const [personal, setPersonal] = useState<string[]>([]);
  const strength = passwordStrength(value, personal);
  const checks = passwordChecks(value, personal);
  const look = strength === "empty" ? null : LOOK[strength];

  return (
    <div>
      <Field
        label={label}
        name={name}
        type="password"
        autoComplete="new-password"
        required
        error={error}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          // the name and email typed in the same form, so the meter can flag them
          const form = e.currentTarget.form;
          const get = (n: string) =>
            (form?.elements.namedItem(n) as HTMLInputElement | null)?.value ??
            "";
          setPersonal([get("fullName"), get("email")].filter(Boolean));
        }}
      />

      <div className="mt-3" aria-live="polite">
        <div className="flex gap-1.5" aria-hidden>
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-300",
                look && n <= look.bars ? look.color : "bg-ink/10",
              )}
            />
          ))}
        </div>
        <p
          className={cn(
            "mt-2 text-sm font-semibold",
            look ? look.text : "text-ink/60",
          )}
        >
          {look ? `Password strength: ${look.label}` : "Password strength"}
        </p>
      </div>

      <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
        {checks.map((c) => (
          <li
            key={c.key}
            className={cn(
              "flex items-start gap-2",
              c.ok ? "text-ink" : "text-ink/60",
            )}
          >
            {c.ok ? (
              <Check
                aria-hidden
                size={15}
                className="mt-0.5 shrink-0 text-[#3f6b2a]"
                strokeWidth={2.5}
              />
            ) : (
              <Circle aria-hidden size={13} className="mt-1 shrink-0" />
            )}
            <span>
              <span className="sr-only">
                {c.ok ? "Done: " : "Still needed: "}
              </span>
              {c.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
