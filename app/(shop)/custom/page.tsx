import type { Metadata } from "next";
import { Monogram } from "@/components/artist/Monogram";
import { InView } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { getArtists } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Custom artwork",
  description: "Ask a Pakistani artist to make something just for you: a portrait, a carved panel, truck-art for your home.",
};

/*
  CUSTOM ARTWORK (Stage 11c). How it works, and every artist taking custom
  orders right now, each with a "Request a piece" button.
*/
const STEPS = [
  { t: "Send your idea", d: "Describe what you'd like, add a size, a budget and reference photos. Free, no obligation." },
  { t: "Get a quote", d: "The artist replies with a price, a date and a deposit of 30–50%." },
  { t: "Pay the deposit", d: "Accept online. Cancel before they start and you get it all back." },
  { t: "Follow along", d: "Progress photos and messages, then you pay the rest online or cash on delivery." },
];

export default async function CustomPage() {
  const artists = (await getArtists()).filter((a) => a.customOrders);
  return (
    <>
      <InView as="section" threshold={0} className="wash-henna-clay texture-grain">
        <Container className="py-20 lg:py-28">
          <p className="rv text-eyebrow text-ink/60">Custom artwork</p>
          <h1 className="rv text-display-2xl mt-6 max-w-4xl text-balance">Made for you, by hand</h1>
          <p className="rv mt-6 max-w-2xl text-lg text-ink/70">
            A portrait of your family, your name in truck-art lettering, a carved panel for your door. Ask one of our artists.
          </p>
          <ol className="rv-stagger mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.t} className="rounded-[0.75rem] bg-paper/80 p-6">
                <p className="font-display text-3xl text-ink/50">{i + 1}</p>
                <p className="mt-2 font-semibold">{s.t}</p>
                <p className="mt-1 text-sm text-ink/65">{s.d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </InView>

      <section className="py-20 lg:py-28">
        <Container>
          <h2 className="text-display-lg">Artists taking requests</h2>
          {artists.length ? (
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {artists.map((a) => (
                <li key={a.slug} className="flex flex-col rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8">
                  <div className="flex items-center gap-4">
                    <Monogram name={a.name} {...(a.avatar ? { src: a.avatar } : {})} className="size-14 shrink-0 text-lg" />
                    <div className="min-w-0">
                      <TransitionLink href={`/artists/${a.slug}`} transition={{ label: a.name }} className="font-display text-xl hover:underline">
                        {a.name}
                      </TransitionLink>
                      <p className="text-sm text-ink/60">
                        {a.discipline} · {a.city}
                      </p>
                    </div>
                  </div>
                  {a.commissionTime && <p className="mt-4 text-sm text-ink/65">Usually takes {a.commissionTime}.</p>}
                  <div className="mt-auto pt-5">
                    <Button href={`/custom/new?artist=${a.slug}`} variant="outline">
                      Request a piece
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-ink/65">No artists are taking custom requests right now. Please check back soon.</p>
          )}
        </Container>
      </section>
    </>
  );
}
