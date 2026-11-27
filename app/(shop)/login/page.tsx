import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/account/AuthShell";
import { LogInForm } from "@/components/account/AuthForms";
import { getArtworkBySlug } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your Untitled Gallery account.",
  robots: { index: false },
};

export default async function LogInPage() {
  const art = await getArtworkBySlug("dawn-over-hunza");
  return (
    <AuthShell
      eyebrow="Your account"
      title="Welcome back"
      intro="Log in to track orders, keep your wishlist and manage your shop."
      artwork={art}
    >
      <Suspense fallback={<div className="min-h-80" aria-hidden />}>
        <LogInForm />
      </Suspense>
    </AuthShell>
  );
}
