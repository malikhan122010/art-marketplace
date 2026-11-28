"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { TransitionLink } from "@/components/motion/TransitionLink";
import {
  logIn,
  requestPasswordReset,
  setNewPassword,
  signUp,
} from "@/lib/actions/auth";
import type { FormState } from "@/lib/validation/auth";
import { Field, FormMessage, OrDivider, SubmitButton } from "./FormBits";
import { GoogleButton } from "./GoogleButton";
import { PasswordWithMeter } from "./PasswordMeter";

/*
  The account forms. Each one sends its fields to a server action
  (lib/actions/auth.ts), which checks them and answers with messages that
  appear right here, without reloading the page.
*/

const empty: FormState = {};

/** where to go after logging in (only pages on this site; checked again on the server) */
function useNext() {
  const next = useSearchParams().get("next") ?? "/account";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

export function LogInForm() {
  const [state, action] = useActionState(logIn, empty);
  const next = useNext();
  const linkError = useSearchParams().get("error") === "link";
  return (
    <>
      <GoogleButton next={next} />
      <OrDivider />
      <form action={action} className="grid gap-5" noValidate>
        <input type="hidden" name="next" value={next} />
        {linkError && !state.message && (
          <FormMessage>
            That link has expired or was already used. Please log in, or ask for
            a new link.
          </FormMessage>
        )}
        <FormMessage ok={state.ok}>{state.message}</FormMessage>
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          error={state.errors?.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={state.errors?.password}
        />
        <TransitionLink
          href="/forgot-password"
          className="-mt-2 justify-self-end text-sm font-semibold text-ink/70 underline underline-offset-4 hover:text-ink"
        >
          Forgot your password?
        </TransitionLink>
        <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-ink/70">
        New here?{" "}
        <TransitionLink
          href={`/signup${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-ink underline underline-offset-4"
        >
          Create an account
        </TransitionLink>
      </p>
    </>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState(signUp, empty);
  const next = useNext();
  if (state.ok) return <FormMessage ok>{state.message}</FormMessage>;
  return (
    <>
      <GoogleButton next={next} />
      <OrDivider />
      <form action={action} className="grid gap-5" noValidate>
        <input type="hidden" name="next" value={next} />
        <FormMessage>{state.message}</FormMessage>
        <Field
          label="Full name"
          name="fullName"
          autoComplete="name"
          required
          defaultValue={state.values?.fullName}
          error={state.errors?.fullName}
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          error={state.errors?.email}
        />
        <Field
          label="Mobile number"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0300 1234567"
          required
          defaultValue={state.values?.phone}
          error={state.errors?.phone}
          hint="For delivery updates. We'll confirm it by SMS at your first Cash on Delivery order."
        />
        <PasswordWithMeter
          label="Password"
          name="password"
          error={state.errors?.password}
        />
        <SubmitButton pendingText="Creating your account…">
          Create account
        </SubmitButton>
        <p className="text-center text-xs leading-relaxed text-ink/60">
          We only use your number for orders and deliveries, and never show it
          publicly. By creating an account you agree to our{" "}
          <TransitionLink href="/terms" className="underline underline-offset-2">
            Terms
          </TransitionLink>{" "}
          and{" "}
          <TransitionLink href="/privacy" className="underline underline-offset-2">
            Privacy
          </TransitionLink>
          .
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-ink/70">
        Already have an account?{" "}
        <TransitionLink
          href={`/login${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-ink underline underline-offset-4"
        >
          Log in
        </TransitionLink>
      </p>
    </>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, empty);
  if (state.ok) return <FormMessage ok>{state.message}</FormMessage>;
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage>{state.message}</FormMessage>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.errors?.email}
      />
      <SubmitButton pendingText="Sending…">Send reset link</SubmitButton>
      <TransitionLink
        href="/login"
        className="text-center text-sm font-semibold text-ink/70 underline underline-offset-4 hover:text-ink"
      >
        Back to log in
      </TransitionLink>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action] = useActionState(setNewPassword, empty);
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage>{state.message}</FormMessage>
      <PasswordWithMeter
        label="New password"
        name="password"
        error={state.errors?.password}
      />
      <Field
        label="Type it again"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        error={state.errors?.confirm}
      />
      <SubmitButton pendingText="Saving…">Save new password</SubmitButton>
    </form>
  );
}
