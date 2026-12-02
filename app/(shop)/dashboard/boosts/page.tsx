import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BoostPanel, type BoostPiece } from "@/components/dashboard/BoostPanel";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { toLocalPhone } from "@/components/shop/OrderBits";
import { requireUser } from "@/lib/auth";
import { getMyApplication } from "@/lib/data/artist-application";
import { boostDate, getMyBoosts, type Boost } from "@/lib/data/boosts";
import { getPaymentDetails } from "@/lib/data/commission";
import { getMyArtworks } from "@/lib/data/my-artworks";
import { getPlatformSettings } from "@/lib/data/settings";
import { formatPKR } from "@/lib/money";

export const metadata: Metadata = {
  title: "Boost a piece",
  robots: { index: false },
};

/* BOOST A PIECE (D75): pay on Easypaisa to show a piece first, tagged "Promoted". */
export default function BoostsPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container className="max-w-4xl">
        <TransitionLink href="/dashboard/artworks" className="text-sm font-semibold text-ink/60 hover:text-ink">
          ← Your artworks
        </TransitionLink>
        <Suspense fallback={<p className="mt-6 text-ink/60">Loading…</p>}>
          <Content />
        </Suspense>
      </Container>
    </section>
  );
}

/** milliseconds since 1970, read at request time (only after connection()) */
function nowMs() {
  return Date.now();
}

function stateOf(id: string, boosts: Boost[], now: number) {
  const mine = boosts.filter((b) => b.artworkId === id); // newest first
  const running = mine
    .filter((b) => b.status === "active" && b.endsAt && Date.parse(b.endsAt) > now)
    .map((b) => b.endsAt!)
    .sort()
    .at(-1);
  const latest = mine[0];
  return {
    waiting: mine.some((b) => b.status === "submitted"),
    runningUntil: running ? boostDate(running) : null,
    rejectedNote: latest?.status === "rejected" ? (latest.adminNote ?? "payment not found") : null,
  };
}

async function Content() {
  await connection(); // personal, and works out "running now" from today's date
  const user = await requireUser("/dashboard/boosts");
  const [mine, items, boosts, settings, pay] = await Promise.all([
    getMyApplication(user.id),
    getMyArtworks(user.id),
    getMyBoosts(),
    getPlatformSettings(),
    getPaymentDetails(),
  ]);
  if (!mine || mine.shop.status !== "approved") redirect("/dashboard");
  const now = nowMs();

  const pieces: BoostPiece[] = items
    .filter((a) => a.status === "published")
    .map((a) => ({
      id: a.id,
      title: a.title,
      image: a.images[0] ? { src: a.images[0].src, width: a.images[0].width, height: a.images[0].height, alt: a.images[0].alt } : null,
      ...stateOf(a.id, boosts, now),
    }));

  return (
    <>
      <h1 className="text-display-lg mt-4">Boost a piece</h1>
      <p className="mt-3 max-w-2xl text-[1.0625rem] leading-relaxed text-ink/70">
        For <strong>{formatPKR(settings.boostPricePKR)}</strong>, a piece shows <strong>first in its category and on Explore</strong> for{" "}
        {settings.boostDays} days, with a small &ldquo;Promoted&rdquo; tag so buyers know it&rsquo;s a paid spot. Pay on Easypaisa, enter the
        transaction ID, and it starts as soon as our team finds the payment.
      </p>

      <div className="mt-8">
        {pieces.length ? (
          <BoostPanel
            pieces={pieces}
            price={settings.boostPricePKR}
            days={settings.boostDays}
            easypaisa={pay.easypaisaNumber ? { number: toLocalPhone(pay.easypaisaNumber), name: pay.easypaisaName } : null}
          />
        ) : (
          <div className="rounded-[0.75rem] bg-paper p-8 text-center ring-1 ring-ink/8">
            <p className="font-display text-2xl">Nothing on sale yet</p>
            <p className="mt-2 text-ink/65">Once a piece is approved and on sale, you can boost it here.</p>
            <div className="mt-6">
              <Button href="/dashboard/artworks" variant="accent">
                Your artworks
              </Button>
            </div>
          </div>
        )}
      </div>

      {boosts.length > 0 && (
        <div className="mt-14">
          <h2 className="font-display text-2xl">Your boosts</h2>
          <ul className="mt-4 divide-y divide-ink/10 rounded-[0.75rem] bg-paper ring-1 ring-ink/8">
            {boosts.map((b) => (
              <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-3.5 text-sm">
                <span className="font-semibold">{b.title}</span>
                <span className="text-ink/65">
                  {formatPKR(b.price)} · {b.days} days · ref {b.reference}
                </span>
                <span className="w-full text-ink/65 sm:w-auto">
                  {b.status === "submitted"
                    ? "Payment being checked"
                    : b.status === "rejected"
                      ? `Not approved${b.adminNote ? `: ${b.adminNote}` : ""}`
                      : `${boostDate(b.startsAt!)} to ${boostDate(b.endsAt!)}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
