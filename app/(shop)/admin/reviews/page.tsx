import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { ReviewCards } from "@/components/shop/ReviewCards";
import { getAdminReviews } from "@/lib/data/reviews";

export const metadata: Metadata = {
  title: "Reviews · Admin",
  robots: { index: false },
};

/* REVIEWS (Stage 11b): newest first; hide abusive ones (with a reason the buyer sees). */
export default function AdminReviewsPage() {
  return (
    <AdminShell path="/admin/reviews" title="Reviews">
      {async () => {
        const rows = await getAdminReviews();
        return (
          <>
            <p className="mb-6 max-w-2xl text-ink/65">
              Reviews appear straight away. Hide one only if it&rsquo;s abusive, shares personal details or isn&rsquo;t
              about the piece. Hidden reviews can be shown again.
            </p>
            <ReviewCards rows={rows} mode="admin" />
          </>
        );
      }}
    </AdminShell>
  );
}
