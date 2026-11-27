import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/account/AuthShell";
import { SignUpForm } from "@/components/account/AuthForms";
import { getArtworkBySlug } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create your Untitled Gallery account.",
  robots: { index: false },
};

export default async function SignUpPage() {
  const art = await getArtworkBySlug("dawn-over-hunza");
  return (
    <AuthShell
      eyebrow="Join the gallery"
      title="Create your account"
      intro="Save pieces you love, check out faster and follow your orders. Artists: start here, then apply to sell."
      artwork={art}
    >
      <Suspense fallback={<div className="min-h-80" aria-hidden />}>
        <SignUpForm />
      </Suspense>
    </AuthShell>
  );
}
