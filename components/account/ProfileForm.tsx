"use client";

import { useActionState } from "react";
import { updateProfile } from "@/lib/actions/auth";
import type { FormState } from "@/lib/validation/auth";
import { Field, FormMessage, SubmitButton } from "./FormBits";

/* Edit your name and mobile number (account page). */
export function ProfileForm({
  fullName,
  phone,
}: {
  fullName: string;
  phone: string;
}) {
  const [state, action] = useActionState<FormState, FormData>(updateProfile, {
    values: { fullName, phone },
  });
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage ok={state.ok}>{state.message}</FormMessage>
      <Field
        label="Full name"
        name="fullName"
        autoComplete="name"
        required
        defaultValue={state.values?.fullName}
        error={state.errors?.fullName}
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
        hint="Changing it means it will be confirmed again by SMS."
      />
      <div className="sm:w-56">
        <SubmitButton pendingText="Saving…">Save details</SubmitButton>
      </div>
    </form>
  );
}
