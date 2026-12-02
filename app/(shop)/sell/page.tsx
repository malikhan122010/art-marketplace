import type { Metadata } from "next";
import {
  BadgeCheck,
  Banknote,
  Frame,
  IdCard,
  Images,
  MapPin,
  PackageCheck,
  Paintbrush,
  ShieldCheck,
  Store,
  Upload,
  UserPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import { InView, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { PaintDrops } from "@/components/motion/PaintDrops";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Words } from "@/components/motion/Words";
import { EarningsCalculator } from "@/components/sell/EarningsCalculator";
import { JoinButton } from "@/components/sell/JoinButton";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getArtistBySlug, getArtworkBySlug } from "@/lib/data/artworks";
import {
  sellBenefits,
  sellChecks,
  sellCodSteps,
  sellFaqs,
  sellSteps,
} from "@/lib/data/sell-content";
import { commissionOn, formatRate } from "@/lib/commission";
import { getPlatformSettings } from "@/lib/data/settings";
import { formatPKR } from "@/lib/money";

export const metadata: Metadata = {
  title: "Sell your artwork",
  description:
    "Open your own shop in Pakistan's gallery for independent artists. Free to join, no monthly or listing fees, a small commission only when you sell.",
};

/*
  SELL YOUR ARTWORK — the artist landing page (Stage 6, BLUEPRINT D24–D27).
  Mood: "artist's atelier". Colour and calm sections alternate:

    1 Hero ............ atelier wash (saffron + indigo)      colour
    2 Why sell here ... paper                               calm
    3 How it works .... pista garden wash                   colour
    4 What we check ... paper-deep                          calm
    5 Commission ...... paper, with the earnings calculator calm
    6 COD for artists . henna & clay wash                   colour
    7 Featured artists  paper                               calm
    8 FAQ ............. paper-deep                          calm
    9 Join ............ truck-night wash                    colour
*/

const ICONS: Record<string, LucideIcon> = {
  frame: Frame,
  map: MapPin,
  wallet: Wallet,
  store: Store,
  brush: Paintbrush,
  check: BadgeCheck,
  register: UserPlus,
  verify: ShieldCheck,
  upload: Upload,
  orders: PackageCheck,
  portfolio: Images,
  original: Paintbrush,
  id: IdCard,
};

const D = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

const FEATURED = [
  {
    artist: "rafiq-ahmed",
    work: "peacock-of-the-grand-trunk-road",
    quote: "Trucks carried my work across the country. Now it hangs in homes.",
  },
  {
    artist: "noor-fatima",
    work: "multani-blue-pottery-vase",
    quote: "Buyers see the brushwork up close, so they understand the price.",
  },
  {
    artist: "karim-bakhsh",
    work: "walnut-jharokha-panel",
    quote:
      "Sixty years of our workshop's craft, finally in front of collectors.",
  },
];

export default async function SellPage() {
  const { commissionRate: rate, boostPricePKR, boostDays } = await getPlatformSettings();
  const pct = formatRate(rate);
  const [heroMain, heroA, heroB] = await Promise.all([
    getArtworkBySlug("dawn-over-hunza"),
    getArtworkBySlug("the-last-ronin"),
    getArtworkBySlug("multani-blue-pottery-vase"),
  ]);
  const featured = await Promise.all(
    FEATURED.map(async (f) => ({
      ...f,
      profile: (await getArtistBySlug(f.artist))!,
      piece: (await getArtworkBySlug(f.work))!,
    })),
  );
  const faqs = sellFaqs(rate, { price: boostPricePKR, days: boostDays });
  const codSteps = sellCodSteps(rate);

  return (
    <>
      {/* 1 · HERO */}
      <InView
        as="section"
        threshold={0}
        className="wash-atelier texture-grain relative overflow-hidden"
      >
        <PaintDrops
          drops={[
            {
              at: { top: "10%", right: "6%" },
              size: 70,
              color: "#24306a",
              seed: 71,
              speed: 40,
              opacity: 0.18,
            },
            {
              at: { bottom: "8%", left: "40%" },
              size: 54,
              color: "#d4607a",
              seed: 73,
              speed: -35,
              opacity: 0.22,
            },
          ]}
        />
        <Container className="grid items-center gap-14 py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-20 lg:py-28">
          <div className="max-w-2xl">
            <p className="rv text-eyebrow text-ink/60">
              For artists &amp; makers
            </p>
            <h1
              className="rv text-display-2xl mt-6 text-balance"
              style={D(100)}
            >
              Your art deserves to be{" "}
              <span className="relative inline-block">
                seen.
                <svg
                  aria-hidden
                  className="rv-draw absolute -bottom-[0.16em] left-0 h-[0.3em] w-full overflow-visible"
                  viewBox="0 0 200 20"
                  preserveAspectRatio="none"
                  style={D(650)}
                >
                  <path
                    d="M4 13 C 50 5, 110 4, 196 9"
                    pathLength={1}
                    fill="none"
                    stroke="var(--color-saffron)"
                    strokeWidth={8}
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p
              className="rv text-lead mt-8 max-w-xl text-ink/75"
              style={D(380)}
            >
              Open your own shop in Pakistan&rsquo;s gallery for independent
              artists. Free to join, no monthly or listing fees, and just {pct}{" "}
              when a piece sells.
            </p>
            <div
              className="rv mt-10 flex flex-wrap items-start gap-4"
              style={D(520)}
            >
              <JoinButton />
              <Button href="#how-it-works" variant="outline" size="lg">
                See how it works
              </Button>
            </div>
            <ul
              className="rv mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink/60"
              style={D(640)}
            >
              <li>✓ No joining fee</li>
              <li>✓ No monthly or listing fees</li>
              <li>✓ You set your prices</li>
            </ul>
          </div>
          <div
            className="grid grid-cols-[1.5fr_1fr] gap-4 sm:gap-5"
            aria-hidden
          >
            <div className="rv-art" style={{ "--i": 0 } as React.CSSProperties}>
              <ArtworkFrame
                image={{ ...heroMain!.image, alt: "" }}
                mat={heroMain!.mat}
                eager
                sizes="(min-width: 1024px) 28vw, 55vw"
              />
            </div>
            <div className="grid gap-4 sm:gap-5">
              {[heroA!, heroB!].map((a, i) => (
                <div
                  key={a.id}
                  className="rv-art"
                  style={{ "--i": i + 1 } as React.CSSProperties}
                >
                  <ArtworkFrame
                    image={{ ...a.image, alt: "" }}
                    mat={a.mat}
                    stageRatio={1}
                    eager
                    sizes="(min-width: 1024px) 18vw, 35vw"
                  />
                </div>
              ))}
            </div>
          </div>
        </Container>
      </InView>

      {/* 2 · WHY SELL HERE */}
      <section className="py-24 lg:py-32">
        <Container>
          <SectionHeading
            eyebrow="Why sell here"
            title="A gallery that works for artists"
          >
            Everything a buyer sees is designed to make your work look its best,
            and everything behind it is designed to keep selling simple.
          </SectionHeading>
          <Stagger
            className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3"
            gap={0.08}
          >
            {sellBenefits.map((b) => {
              const Icon = ICONS[b.icon];
              return (
                <StaggerItem key={b.title}>
                  <span className="grid size-12 place-items-center rounded-full bg-saffron/20 text-ink">
                    <Icon size={22} strokeWidth={1.6} />
                  </span>
                  <h3 className="mt-5 font-display text-[1.5rem] leading-tight">
                    {b.title}
                  </h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/70">
                    {b.text}
                  </p>
                </StaggerItem>
              );
            })}
          </Stagger>
        </Container>
      </section>

      {/* 3 · HOW IT WORKS */}
      <section
        id="how-it-works"
        className="wash-pista-garden texture-grain scroll-mt-18 py-24 lg:py-32"
      >
        <Container>
          <SectionHeading
            eyebrow="How it works"
            title="From studio to collector in four steps"
            align="center"
          />
          <InView className="relative mt-16 lg:mt-20">
            {/* a painted line joining the steps, drawn as the section arrives (desktop) */}
            <svg
              aria-hidden
              className="rv-draw absolute top-7 right-[12%] left-[12%] hidden h-4 lg:block"
              viewBox="0 0 1000 20"
              preserveAspectRatio="none"
              style={D(300)}
            >
              <path
                d="M0 10 C 160 2, 330 18, 500 10 S 840 2, 1000 10"
                pathLength={1}
                fill="none"
                stroke="var(--color-indigo)"
                strokeOpacity={0.35}
                strokeWidth={4}
                strokeLinecap="round"
                style={{ transitionDuration: "1.6s" }}
              />
            </svg>
            <ol className="relative grid gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {sellSteps.map((s, i) => {
                const Icon = ICONS[s.icon];
                return (
                  <li
                    key={s.title}
                    className="rv text-center"
                    style={D(250 + i * 220)}
                  >
                    <span className="relative mx-auto grid size-14 place-items-center rounded-full bg-paper text-ink shadow-[0_10px_24px_-14px_rgb(22_19_15/0.6)]">
                      <Icon size={22} strokeWidth={1.6} />
                      <span className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-indigo text-[0.75rem] font-bold text-paper">
                        {i + 1}
                      </span>
                    </span>
                    <h3 className="mt-6 font-display text-[1.5rem] leading-tight">
                      {s.title}
                    </h3>
                    <p className="mx-auto mt-3 max-w-xs text-[0.9375rem] leading-relaxed text-ink/70">
                      {s.text}
                    </p>
                  </li>
                );
              })}
            </ol>
          </InView>
        </Container>
      </section>

      {/* 4 · WHAT WE CHECK */}
      <section className="bg-paper-deep py-24 lg:py-32">
        <Container className="grid gap-14 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <SectionHeading
            eyebrow="What we check"
            title="Verified artists, original work"
          >
            Every artist is reviewed by a person before their first piece goes
            on the wall. It keeps quality high and gives buyers the confidence
            to spend on original art.
          </SectionHeading>
          <Stagger className="grid gap-4" gap={0.1}>
            {sellChecks.map((c) => {
              const Icon = ICONS[c.icon];
              return (
                <StaggerItem
                  key={c.title}
                  className="flex gap-5 rounded-[0.5rem] bg-paper p-6 ring-1 ring-ink/6"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-indigo/10 text-indigo">
                    <Icon size={20} strokeWidth={1.7} />
                  </span>
                  <div>
                    <h3 className="font-display text-[1.375rem] leading-tight">
                      {c.title}
                    </h3>
                    <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/70">
                      {c.text}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </Container>
      </section>

      {/* 5 · COMMISSION + EARNINGS CALCULATOR */}
      <section id="commission" className="scroll-mt-18 py-24 lg:py-32">
        <Container className="grid items-start gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading
              eyebrow="Transparent commission"
              title={`${pct}, only when you sell`}
            >
              No joining fee, no monthly fee, no listing fee. Shipping is
              charged separately and goes to you.
            </SectionHeading>
            <InView className="mt-10">
              <dl
                className="rv grid grid-cols-3 gap-px overflow-hidden rounded-[0.5rem] bg-ink/10 text-center"
                style={D(300)}
              >
                {[
                  ["Sale price", formatPKR(10000)],
                  [`Commission (${pct})`, formatPKR(commissionOn(10000, rate))],
                  ["You receive", formatPKR(10000 - commissionOn(10000, rate))],
                ].map(([k, v]) => (
                  <div key={k} className="bg-paper-deep px-3 py-5">
                    <dt className="text-[0.8125rem] text-ink-soft">{k}</dt>
                    <dd className="mt-1 font-display text-[1.375rem] tabular-nums sm:text-[1.625rem]">
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="rv mt-4 text-sm text-ink-soft" style={D(400)}>
                Example excludes shipping. Commission is only recorded once an
                order is delivered.
              </p>
            </InView>
          </div>
          <InView className="rv" style={D(200)}>
            <EarningsCalculator rate={rate} />
          </InView>
        </Container>
      </section>

      {/* 6 · CASH ON DELIVERY FOR ARTISTS */}
      <section className="wash-henna-clay texture-grain py-24 lg:py-32">
        <Container className="grid gap-14 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <SectionHeading
            eyebrow="Cash on Delivery"
            title="How COD works for you"
          >
            Many buyers in Pakistan prefer to pay when the parcel arrives.
            Here&rsquo;s what that means for you as the seller.
          </SectionHeading>
          <InView>
            <ol className="grid gap-3">
              {codSteps.map((s, i) => (
                <li
                  key={s.title}
                  className="rv flex gap-5 rounded-[0.5rem] bg-paper/80 p-5 backdrop-blur-sm sm:p-6"
                  style={D(150 + i * 140)}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-display text-paper">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-[1.25rem] leading-tight">
                      {s.title}
                    </h3>
                    <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink/70">
                      {s.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <p
              className="rv mt-5 flex items-center gap-2 text-sm text-ink/70"
              style={D(800)}
            >
              <Banknote size={17} strokeWidth={1.7} aria-hidden /> Online
              payments are simpler still: the payment provider holds the money
              and pays you after dispatch.
            </p>
          </InView>
        </Container>
      </section>

      {/* 7 · FEATURED ARTISTS */}
      <section className="py-24 lg:py-32">
        <Container>
          <SectionHeading
            eyebrow="Artists already here"
            title="Join makers from across Pakistan"
          />
          <Stagger
            className="mt-14 grid gap-10 md:grid-cols-3 lg:mt-20 lg:gap-12"
            gap={0.12}
          >
            {featured.map(({ profile, piece, quote }) => (
              <StaggerItem key={profile.slug}>
                <TransitionLink
                  href={`/artists/${profile.slug}`}
                  transition={{ label: profile.name }}
                  className="group block"
                >
                  <ArtworkFrame
                    image={piece.image}
                    mat={piece.mat}
                    stageRatio={1}
                    interactive
                    sizes="(min-width: 768px) 30vw, 90vw"
                  />
                  <blockquote className="mt-6 font-display text-[1.25rem] leading-snug italic">
                    &ldquo;{quote}&rdquo;
                  </blockquote>
                  <p className="mt-3 text-sm font-semibold">
                    <span className="title-line">{profile.name}</span>
                  </p>
                  <p className="text-sm text-ink/60">
                    {profile.discipline} · {profile.city}
                  </p>
                </TransitionLink>
              </StaggerItem>
            ))}
          </Stagger>
          <p className="mt-10 text-sm text-ink/60">
            Sample artists and quotes, shown while the gallery is being built.
          </p>
        </Container>
      </section>

      {/* 8 · FAQ */}
      <section id="faq" className="bg-paper-deep scroll-mt-18 py-24 lg:py-32">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <SectionHeading
            eyebrow="Questions"
            title="Everything artists ask us"
          />
          <InView>
            <div
              className="rv divide-y divide-ink/12 border-y border-ink/12"
              style={D(200)}
            >
              {faqs.map((f) => (
                <details key={f.q} className="faq group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-[1.25rem] leading-snug sm:text-[1.375rem] [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span aria-hidden className="relative size-4 shrink-0">
                      <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-current" />
                      <span className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-current transition-transform duration-300 group-open:scale-y-0" />
                    </span>
                  </summary>
                  <p className="max-w-2xl pb-6 text-[0.9375rem] leading-relaxed text-ink/70">
                    {f.a}
                  </p>
                </details>
              ))}
            </div>
          </InView>
        </Container>
      </section>

      {/* 9 · JOIN */}
      <InView
        as="section"
        className="wash-truck-night texture-grain relative overflow-hidden py-28 lg:py-40"
      >
        <PaintDrops
          drops={[
            {
              at: { top: "14%", left: "8%" },
              size: 80,
              color: "#e9a23b",
              seed: 79,
              speed: 40,
              opacity: 0.35,
            },
            {
              at: { bottom: "12%", right: "10%" },
              size: 64,
              color: "#d4607a",
              seed: 83,
              speed: -40,
              opacity: 0.4,
            },
          ]}
        />
        <Container className="text-center">
          <h2
            aria-label="Ready to open your shop?"
            className="rv-words text-display-xl mx-auto max-w-3xl text-balance"
          >
            <Words text="Ready to open your shop?" />
          </h2>
          <p
            className="rv text-lead mx-auto mt-8 max-w-xl text-paper/75"
            style={D(400)}
          >
            Register, get verified and put your first piece on the wall. Free to
            join, {pct} only when you sell.
          </p>
          <div className="rv mt-12 flex justify-center" style={D(550)}>
            <JoinButton tone="light" />
          </div>
          <p className="rv mt-8 text-sm text-paper/60" style={D(650)}>
            Prefer to look around first?{" "}
            <TransitionLink
              href="/explore"
              transition={{ label: "Explore", variant: "explore" }}
              className="font-semibold text-paper underline underline-offset-4"
            >
              Explore the gallery
            </TransitionLink>
          </p>
        </Container>
      </InView>
    </>
  );
}
