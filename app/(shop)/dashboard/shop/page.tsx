import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ShopForm } from "@/components/dashboard/ShopForm";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyApplication } from "@/lib/data/artist-application";
import { getCategories } from "@/lib/data/artworks";
import { publicStorageUrl } from "@/lib/storage-url";

export const metadata: Metadata = {
  title: "Shop profile",
  robots: { index: false },
};

/* SHOP PROFILE (Stage 8b): approved artists edit what buyers see. */
export default function ShopProfilePage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-3xl">
        <TransitionLink
          href="/dashboard"
          className="text-sm font-semibold text-ink/60 hover:text-ink"
        >
          ← Dashboard
        </TransitionLink>
        <h1 className="text-display-lg mt-4">Shop profile</h1>
        <p className="text-lead mt-4 text-ink/70">
          What buyers see on your artist page. Changes go live as soon as you
          save.
        </p>
        <div className="mt-10">
          <Suspense
            fallback={<p className="text-ink/60">Loading your shop…</p>}
          >
            <ShopContent />
          </Suspense>
        </div>
      </Container>
    </section>
  );
}

async function ShopContent() {
  const user = await requireUser("/dashboard/shop");
  const [mine, categories] = await Promise.all([
    getMyApplication(user.id),
    getCategories(),
  ]);
  if (!mine || mine.shop.status !== "approved") redirect("/dashboard");
  const s = mine.shop;
  return (
    <ShopForm
      defaults={{
        slug: s.slug,
        name: s.name,
        city: s.city,
        discipline: s.discipline,
        bio: s.bio,
        story: s.story,
        years_practising: s.yearsPractising,
        art_forms: s.artForms,
        custom_orders: s.customOrders,
        commission_time: s.commissionTime,
        avatar_path: s.avatarPath,
        avatar_url: s.avatarPath
          ? publicStorageUrl("avatars", s.avatarPath)
          : null,
      }}
      worlds={categories.map((c) => ({ slug: c.slug, name: c.name }))}
    />
  );
}
