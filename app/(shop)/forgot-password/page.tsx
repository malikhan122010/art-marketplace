import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/account/AuthShell";
import { ForgotPasswordForm } from "@/components/account/AuthForms";
import { getArtworkBySlug } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Choose a new password for your account.",
  robots: { index: false },
};

export default async function ForgotPasswordPage() {
  const art = await getArtworkBySlug("dawn-over-hunza");
  return (
    <AuthShell
      eyebrow="Your account"
      title="Forgot your password?"
      intro="Enter your email and we'll send you a link to choose a new one."
      artwork={art}
    >
      <Suspense fallback={<div className="min-h-80" aria-hidden />}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
