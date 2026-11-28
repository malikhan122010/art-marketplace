import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OPEN_STATUSES } from "@/components/custom/CustomBits";
import { CustomList } from "@/components/custom/CustomList";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyApplication } from "@/lib/data/artist-application";
import { getShopCustomRequests } from "@/lib/data/custom";

export const metadata: Metadata = {
  title: "Custom requests",
  robots: { index: false },
};

/* CUSTOM REQUESTS for the artist (Stage 11c): open ones first, then finished. */
export default function ShopRequestsPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-4xl">
        <TransitionLink href="/dashboard" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Dashboard
        </TransitionLink>
        <h1 className="text-display-lg mt-4">Custom requests</h1>
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading…</p>}>
          <Content />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content() {
  const user = await requireUser("/dashboard/requests");
  const mine = await getMyApplication(user.id);
  if (!mine || !["approved", "suspended"].includes(mine.shop.status)) redirect("/dashboard");
  const rows = await getShopCustomRequests(mine.shop.id);
  const open = rows.filter((r) => OPEN_STATUSES.includes(r.status));
  const done = rows.filter((r) => !OPEN_STATUSES.includes(r.status));
  return (
    <>
      <p className="mt-2 text-ink/65">
        Reply to new requests with a quote. Buyers pay a deposit to accept; you start, share progress, and mark the piece
        ready. Turn custom orders on or off in your{" "}
        <TransitionLink href="/dashboard/shop" className="font-semibold underline underline-offset-4">
          shop profile
        </TransitionLink>
        .
      </p>
      <h2 className="mt-10 font-display text-2xl">Open ({open.length})</h2>
      <div className="mt-4">
        {open.length ? (
          <CustomList rows={open} view="artist" base="/dashboard/requests" />
        ) : (
          <p className="rounded-[0.75rem] bg-paper px-5 py-8 text-center text-ink/60 ring-1 ring-ink/8">No open requests right now.</p>
        )}
      </div>
      {done.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-2xl">Finished</h2>
          <div className="mt-4">
            <CustomList rows={done} view="artist" base="/dashboard/requests" />
          </div>
        </>
      )}
    </>
  );
}
