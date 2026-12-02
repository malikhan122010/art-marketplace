import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CustomBriefForm } from "@/components/custom/CustomBriefForm";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyAddresses } from "@/lib/data/addresses";
import { getArtistBySlug } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Request a custom piece",
  robots: { index: false },
};

/** YYYY-MM-DD, n days from now (only call at request time, after connection()) */
function daysFromToday(n: number) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

/* SEND A BRIEF (Stage 11c). Needs a login; the artist comes from ?artist=slug. */
export default function NewCustomRequestPage({ searchParams }: PageProps<"/custom/new">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-3xl">
        <TransitionLink href="/custom" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Custom artwork
        </TransitionLink>
        <Suspense fallback={<p className="mt-8 text-ink/60">Loading…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/custom/new">["searchParams"] }) {
  // this page is always personal: render it at request time, before anything reads the clock
  // (the Supabase login check does, too)
  await connection();
  const { artist: raw } = await searchParams;
  const slug = typeof raw === "string" ? raw : "";
  await requireUser(`/custom/new?artist=${encodeURIComponent(slug)}`);
  const artist = /^[a-z0-9-]{1,80}$/.test(slug) ? await getArtistBySlug(slug) : undefined;
  if (!artist || !artist.customOrders) {
    return (
      <div className="mt-8 rounded-[0.75rem] bg-paper p-8 text-center ring-1 ring-ink/8">
        <p className="font-display text-2xl">Choose an artist first</p>
        <p className="mt-2 text-ink/65">This artist isn&rsquo;t taking custom requests right now.</p>
        <div className="mt-6">
          <Button href="/custom" variant="accent">See who&rsquo;s taking requests</Button>
        </div>
      </div>
    );
  }
  const addresses = await getMyAddresses();
  const city = (addresses.find((a) => a.isDefault) ?? addresses[0])?.city ?? "";
  // earliest "needed by" date: 3 days from today
  const minDate = daysFromToday(3);
  return (
    <>
      <p className="text-eyebrow mt-6 text-ink/60">Custom request</p>
      <h1 className="text-display-lg mt-3">Ask {artist.name}</h1>
      <p className="mt-3 text-ink/65">
        {artist.discipline} · {artist.city}
        {artist.commissionTime ? ` · usually takes ${artist.commissionTime}` : ""}
      </p>
      <div className="mt-8">
        <CustomBriefForm artist={{ slug: artist.slug, name: artist.name }} city={city} minDate={minDate} />
      </div>
    </>
  );
}
