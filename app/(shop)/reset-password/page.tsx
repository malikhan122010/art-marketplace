import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/account/AuthShell";
import { NewPasswordForm } from "@/components/account/AuthForms";
import { getArtworkBySlug } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Choose a new password",
  description: "Choose a new password for your account.",
  robots: { index: false },
};

export default async function ResetPasswordPage() {
  const art = await getArtworkBySlug("dawn-over-hunza");
  return (
    <AuthShell
      eyebrow="Your account"
      title="Choose a new password"
      intro="Pick something you haven't used before."
      artwork={art}
    >
      <Suspense fallback={<div className="min-h-80" aria-hidden />}>
        <NewPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
