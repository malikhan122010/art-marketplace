import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountNav } from "@/components/account/AccountNav";
import { WishlistView } from "@/components/shop/WishlistView";
import { Container } from "@/components/ui/Container";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Your wishlist",
  robots: { index: false },
};

/* YOUR WISHLIST (Stage 11a, D52): open to everyone; logged-in people see it as an account tab. */
export default function WishlistPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container>
        <p className="text-eyebrow text-ink/60">Saved for later</p>
        <h1 className="text-display-lg mt-3">Your wishlist</h1>
        <Suspense fallback={<p className="mt-10 text-ink/60">Loading your wishlist…</p>}>
          <Content />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content() {
  const user = await getCurrentUser();
  return (
    <>
      {user && <AccountNav />}
      <div className="mt-10">
        <WishlistView loggedIn={!!user} />
      </div>
    </>
  );
}
