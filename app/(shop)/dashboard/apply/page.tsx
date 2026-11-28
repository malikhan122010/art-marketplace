import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  ApplicationForm,
  type ApplicationDefaults,
} from "@/components/dashboard/ApplicationForm";
import { ReviewFeedback } from "@/components/dashboard/ReviewFeedback";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyApplication, signedUrls } from "@/lib/data/artist-application";
import { getCategories } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Apply to sell",
  robots: { index: false },
};

/*
  APPLY TO SELL (Stage 8a). Needs a login. First-time applicants get an empty
  form; if we asked for changes, their earlier answers and uploads are filled
  in. Approved or rejected shops are sent to the dashboard instead.
*/
export default function ApplyPage() {
  return (
    <section className="wash-atelier texture-grain min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-3xl">
        <p className="text-eyebrow text-ink/60">Sell with us</p>
        <h1 className="text-display-lg mt-4 text-balance">
          Apply to open your shop
        </h1>
        <p className="text-lead mt-5 text-ink/70">
          About ten minutes. Our team reviews every artist by hand, gives you a
          quick call, and usually replies within a few working days.
        </p>
        <div className="mt-12">
          <Suspense
            fallback={<p className="text-ink/60">Loading your application…</p>}
          >
            <ApplyContent />
          </Suspense>
        </div>
      </Container>
    </section>
  );
}

function toLocal(phone: string | null) {
  const m = phone?.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : (phone ?? "");
}

async function ApplyContent() {
  const user = await requireUser("/dashboard/apply");
  const [mine, categories] = await Promise.all([
    getMyApplication(user.id),
    getCategories(),
  ]);
  if (mine && !["pending", "changes_requested"].includes(mine.shop.status))
    redirect("/dashboard");

  const app = mine?.application;
  const ver = mine?.verification;
  const [portfolioUrls, verUrls] = await Promise.all([
    signedUrls("portfolio", app?.portfolioPhotos ?? []),
    signedUrls(
      "verification",
      ver ? [ver.cnicFront, ver.cnicBack, ver.selfie] : [],
    ),
  ]);

  const defaults: ApplicationDefaults = {
    name: mine?.shop.name ?? user.fullName ?? "",
    slug: mine?.shop.slug ?? "",
    city: mine?.shop.city ?? "",
    discipline: mine?.shop.discipline ?? "",
    bio: mine?.shop.bio ?? "",
    story: mine?.shop.story ?? "",
    years_practising: mine?.shop.yearsPractising ?? 0,
    art_forms: mine?.shop.artForms ?? [],
    portfolio_links: app?.portfolioLinks ?? [],
    phone: toLocal(app?.phone ?? user.phone),
    street_address: app?.streetAddress ?? "",
    portfolio: (app?.portfolioPhotos ?? []).map((path, i) => ({
      path,
      preview: portfolioUrls[i],
    })),
    cnic_front: ver ? { path: ver.cnicFront, preview: verUrls[0] } : undefined,
    cnic_back: ver ? { path: ver.cnicBack, preview: verUrls[1] } : undefined,
    selfie: ver ? { path: ver.selfie, preview: verUrls[2] } : undefined,
    selfie_kind: ver?.selfieKind ?? "photo",
  };

  return (
    <>
      {mine?.shop.status === "changes_requested" && app && (
        <div className="mb-6">
          <ReviewFeedback reasons={app.reviewReasons} note={app.reviewNote} />
        </div>
      )}
      <ApplicationForm
        defaults={defaults}
        worlds={categories.map((c) => ({ slug: c.slug, name: c.name }))}
      />
    </>
  );
}
