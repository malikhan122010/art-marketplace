import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountNav } from "@/components/account/AccountNav";
import { CustomList } from "@/components/custom/CustomList";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyCustomRequests } from "@/lib/data/custom";

export const metadata: Metadata = {
  title: "Custom requests",
  robots: { index: false },
};

/* YOUR CUSTOM REQUESTS (Stage 11c). */
export default function MyRequestsPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container>
        <p className="text-eyebrow text-ink/60">Your account</p>
        <h1 className="text-display-lg mt-3">Custom requests</h1>
        <AccountNav />
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading…</p>}>
          <Content />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content() {
  const user = await requireUser("/account/requests");
  const rows = await getMyCustomRequests(user.id);
  return (
    <div className="mt-8 max-w-4xl">
      {rows.length ? (
        <CustomList rows={rows} view="buyer" base="/account/requests" />
      ) : (
        <div className="rounded-[0.75rem] bg-paper p-10 text-center ring-1 ring-ink/8">
          <p className="font-display text-2xl">No custom requests yet</p>
          <p className="mt-2 text-ink/65">Ask an artist to make something just for you.</p>
          <div className="mt-6">
            <Button href="/custom" variant="accent">
              Start a custom request
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
