import { InView } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

/*
  HOMEPAGE · WHAT WE DO (D65, replaces the "Commission a piece" section)
  What the gallery takes care of, for buyers and artists, as numbered steps
  in the same style as "How COD works for you" on the Sell page.
  Calm section: paper-deep with paper cards.
*/

const DUTIES = [
  {
    title: "We check every artist",
    text: "A person reviews each artist and their work before anything goes on sale, so what you see is original.",
  },
  {
    title: "We show the art properly",
    text: "Every piece is shown large and whole on a neutral mat, in its true colours, never cropped.",
  },
  {
    title: "We handle checkout",
    text: "Pay online or with Cash on Delivery. Prices, stock and shipping are checked on every order.",
  },
  {
    title: "We keep Cash on Delivery safe",
    text: "Phone numbers are confirmed with a code before paying on delivery, which keeps fake orders away from artists.",
  },
  {
    title: "We step in when something goes wrong",
    text: "If a piece arrives damaged or not as described, report it within 3 days. Our team looks at both sides and decides fairly.",
  },
  {
    title: "Artists run their shop in one place",
    text: "Orders, custom requests, reviews and earnings, all from one simple dashboard.",
  },
];

const D = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export function WhatWeDo() {
  return (
    <section className="bg-paper-deep py-24 lg:py-32">
      <Container className="grid gap-14 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <SectionHeading eyebrow="What we do" title="We run the gallery, the artists make the art">
          Here&rsquo;s what we take care of, so buyers can collect with confidence and artists can spend their time
          in the studio.
        </SectionHeading>
        <InView>
          <ol className="grid gap-3">
            {DUTIES.map((s, i) => (
              <li key={s.title} className="rv flex gap-5 rounded-[0.5rem] bg-paper p-5 ring-1 ring-ink/6 sm:p-6" style={D(150 + i * 120)}>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-display text-paper">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-[1.25rem] leading-tight">{s.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink/70">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </InView>
      </Container>
    </section>
  );
}
