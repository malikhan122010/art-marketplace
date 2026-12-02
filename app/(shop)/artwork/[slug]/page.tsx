import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { JsonLd, absolute } from "@/components/seo/JsonLd";
import { site } from "@/lib/site";
import { BadgeCheck, Banknote, Brush, Package, Truck } from "lucide-react";
import { ArtworkRow } from "@/components/artwork/ArtworkRow";
import { ArtworkViewer } from "@/components/artwork/ArtworkViewer";
import { NoteTaste } from "@/components/artwork/NoteTaste";
import { PriceTag } from "@/components/artwork/PriceTag";
import { PurchaseActions } from "@/components/artwork/PurchaseActions";
import { InView, Reveal } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Words } from "@/components/motion/Words";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionIntro } from "@/components/ui/SectionIntro";
import { washFromPalette } from "@/lib/color";
import { getArtworkPage, getArtworks } from "@/lib/data/artworks";
import { formatPKR } from "@/lib/money";

/*
  ARTWORK PAGE  (BLUEPRINT §6, hybrid layout)
  Left: the piece, whole and uncropped, with close-ups and full-screen zoom.
  Right: everything a buyer needs, staying in view while you look.
  Below: the story, how it was made, the artist, related work and reviews.
  The background is softly tinted with the artwork's own colours (D13).
*/

/*
  These pages read their address (the slug) at the top, so they can't share one
  general "instant" frame. Let them load as whole pages (still pre-built and
  cached). Without this, background refreshes failed with a white screen.
*/
export const instant = false;

export async function generateStaticParams() {
  const all = await getArtworks();
  return all.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/artwork/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getArtworkPage(slug);
  if (!data) return {};
  const title = `${data.artwork.title} by ${data.artwork.artist.name}`;
  const description = short(`${data.artwork.medium}, ${data.artwork.dimensions}. ${data.detail.description}`);
  return {
    title,
    description,
    alternates: { canonical: `/artwork/${slug}` },
    openGraph: { title, description, url: `/artwork/${slug}` },
  };
}

function short(t: string, n = 158) {
  const s = t.replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s;
}


const KIND_LABEL = {
  original: "Original artwork",
  print: "Signed limited-edition print",
  handmade: "Handmade piece",
} as const;
const D = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

function Stars({ rating }: { rating: number }) {
  return (
    <span
      aria-label={`${rating} out of 5`}
      className="tracking-[0.15em] text-saffron"
    >
      {"★★★★★".slice(0, rating)}
      <span className="text-current/20">{"★★★★★".slice(rating)}</span>
    </span>
  );
}

export default async function ArtworkPage({
  params,
}: PageProps<"/artwork/[slug]">) {
  const { slug } = await params;
  const data = await getArtworkPage(slug);
  if (!data) notFound();
  const { artwork, detail, artist, reviews, related, categoryName } = data;
  const soldOut = detail.quantity < 1;

  const facts: [string, string][] = [
    ["Dimensions", artwork.dimensions],
    ["Medium", artwork.medium],
    ["Materials", detail.materials.join(", ")],
    ["Year", String(detail.year)],
    [
      "Availability",
      detail.kind === "original"
        ? "One of a kind: 1 available"
        : `${detail.quantity} available`,
    ],
    ...(detail.framing
      ? ([["Framing", detail.framing]] as [string, string][])
      : []),
  ];

  const avg = reviews.length ? reviews.reduce((t, r) => t + r.rating, 0) / reviews.length : 0;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: artwork.title,
    description: short(detail.description, 500),
    image: absolute(site.url, artwork.image.src),
    url: `${site.url}/artwork/${artwork.slug}`,
    category: categoryName,
    material: artwork.medium,
    brand: { "@type": "Brand", name: artwork.artist.name },
    offers: {
      "@type": "Offer",
      price: artwork.pricePKR,
      priceCurrency: "PKR",
      availability: soldOut ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Person", name: artwork.artist.name },
      url: `${site.url}/artwork/${artwork.slug}`,
    },
    ...(reviews.length
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: Number(avg.toFixed(1)), reviewCount: reviews.length },
          review: reviews.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.name },
            datePublished: r.date,
            reviewBody: r.text,
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
          })),
        }
      : {}),
  };

  return (
    <>
      <JsonLd data={ld} />
      {/* 1 · Main: viewer + details, tinted with the artwork's own colours */}
      <section
        className="texture-grain"
        style={{ background: washFromPalette(artwork.palette, 0.3) }}
      >
        <Container className="pt-8 pb-20 lg:pt-12 lg:pb-28">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-ink/60">
            <TransitionLink
              href="/"
              transition={{ label: "Home" }}
              className="hover:text-ink"
            >
              Home
            </TransitionLink>
            <span className="mx-2">/</span>
            <TransitionLink
              href={`/category/${artwork.category}`}
              transition={{ label: categoryName, variant: artwork.category }}
              className="hover:text-ink"
            >
              {categoryName}
            </TransitionLink>
            <span className="mx-2">/</span>
            <span aria-current="page" className="text-ink/85">
              {artwork.title}
            </span>
          </nav>

          <div className="grid items-start gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16 xl:gap-24">
            <Reveal>
              <ArtworkViewer
                image={artwork.image}
                mat={artwork.mat}
                photos={data.photos}
              />
            </Reveal>

            <InView className="lg:sticky lg:top-24">
              <p className="rv text-eyebrow text-ink/60">
                {categoryName} · {KIND_LABEL[detail.kind]}
              </p>
              <h1
                aria-label={artwork.title}
                className="rv-words text-display-xl mt-4 text-balance"
                style={D(100)}
              >
                <Words text={artwork.title} />
              </h1>
              <p className="rv mt-4 text-lg" style={D(260)}>
                by{" "}
                <TransitionLink
                  href={`/artists/${artist.slug}`}
                  transition={{ label: artist.name }}
                  className="title-line font-semibold"
                >
                  {artist.name}
                </TransitionLink>
                <span className="text-ink/60">, {artist.city}</span>
                <BadgeCheck
                  aria-label="Verified artist"
                  size={18}
                  className="ml-2 inline -translate-y-0.5 text-multani"
                />
              </p>

              <div
                className="rv mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-1"
                style={D(340)}
              >
                <PriceTag amount={artwork.pricePKR} className="text-[2rem]" />
                <span className="text-sm text-ink/60">
                  + {formatPKR(detail.shippingFeePKR)} delivery
                </span>
              </div>

              <div className="rv mt-5 flex flex-wrap gap-2" style={D(400)}>
                <Badge>{KIND_LABEL[detail.kind]}</Badge>
                {artwork.codAvailable ? (
                  <Badge tone="success">Cash on Delivery available</Badge>
                ) : (
                  <Badge>Online payment only</Badge>
                )}
                {artist.customOrders && (
                  <Badge tone="accent">Custom orders open</Badge>
                )}
              </div>

              <div className="rv mt-8" style={D(460)}>
                <PurchaseActions
                  artworkId={artwork.id}
                  slug={artwork.slug}
                  stock={detail.quantity}
                  soldOut={soldOut}
                  category={artwork.category}
                />
                <NoteTaste category={artwork.category} />
              </div>

              <dl
                className="rv mt-10 divide-y divide-ink/10 border-y border-ink/10 text-[0.9375rem]"
                style={D(540)}
              >
                {facts.map(([k, v]) => (
                  <div
                    key={k}
                    className="grid grid-cols-[8.5rem_1fr] gap-4 py-3"
                  >
                    <dt className="text-ink/60">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>

              <ul className="rv mt-8 space-y-4 text-[0.9375rem]" style={D(620)}>
                <li className="flex gap-3">
                  <Package
                    size={20}
                    strokeWidth={1.5}
                    className="mt-0.5 shrink-0 text-henna"
                  />
                  <span>
                    Packed by the artist and dispatched within{" "}
                    <strong className="font-semibold">
                      {detail.dispatchDays}
                    </strong>
                    , then delivered by courier anywhere in Pakistan.
                  </span>
                </li>
                <li className="flex gap-3">
                  <Banknote
                    size={20}
                    strokeWidth={1.5}
                    className="mt-0.5 shrink-0 text-henna"
                  />
                  <span>
                    {artwork.codAvailable
                      ? "Pay in cash when it arrives, or pay online."
                      : "Because of its size and value, this piece is paid online before dispatch."}
                  </span>
                </li>
                <li className="flex gap-3">
                  <BadgeCheck
                    size={20}
                    strokeWidth={1.5}
                    className="mt-0.5 shrink-0 text-henna"
                  />
                  <span>
                    {detail.kind === "print"
                      ? "A signed, numbered print from the artist's own edition. The artist and listing are verified by our team."
                      : "An original, signed by the artist. The artist and listing are verified by our team."}
                  </span>
                </li>
                <li className="flex gap-3">
                  <Truck
                    size={20}
                    strokeWidth={1.5}
                    className="mt-0.5 shrink-0 text-henna"
                  />
                  <span>
                    Delivery is charged separately (
                    {formatPKR(detail.shippingFeePKR)} for this piece).
                  </span>
                </li>
              </ul>

              {artist.customOrders && (
                <div
                  className="rv mt-8 flex gap-4 rounded-[2px] bg-paper/70 p-5 backdrop-blur-sm"
                  style={D(700)}
                >
                  <Brush
                    size={22}
                    strokeWidth={1.5}
                    className="mt-0.5 shrink-0 text-rose"
                  />
                  <div>
                    <p className="font-semibold">
                      Want something like this, made for you?
                    </p>
                    <p className="mt-1 text-sm text-ink/65">
                      {artist.name} takes commissions, usually{" "}
                      {artist.commissionTime}.
                    </p>
                    <Button
                      href={`/custom/new?artist=${artist.slug}`}
                      variant="ghost"
                      className="mt-3 text-sm"
                    >
                      Ask about a commission <span className="nudge">→</span>
                    </Button>
                  </div>
                </div>
              )}
            </InView>
          </div>
        </Container>
      </section>

      {/* 2 · About the piece */}
      <section className="py-24 lg:py-32">
        <Container className="grid gap-14 lg:grid-cols-2 lg:gap-24">
          <InView>
            <p className="rv text-eyebrow text-ink/60">About this piece</p>
            <p
              className="rv mt-6 font-display text-[1.75rem] leading-snug text-balance"
              style={D(120)}
            >
              {detail.description}
            </p>
          </InView>
          <InView>
            <p className="rv text-eyebrow text-ink/60">How it was made</p>
            <p className="rv mt-6 text-lead text-ink/75" style={D(120)}>
              {detail.process}
            </p>
            <ul className="rv mt-6 flex flex-wrap gap-2" style={D(220)}>
              {detail.materials.map((m) => (
                <li key={m}>
                  <Badge>{m}</Badge>
                </li>
              ))}
            </ul>
          </InView>
        </Container>
      </section>

      {/* 3 · The artist */}
      <section className="bg-paper-deep py-24 lg:py-32">
        <Container>
          <InView className="grid items-center gap-10 lg:grid-cols-[auto_1fr_auto] lg:gap-14">
            <span className="rv-pop grid size-24 place-items-center rounded-full bg-ink font-display text-3xl text-paper">
              {artist.name
                .replace(/^Ustad\s+/i, "")
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div>
              <p className="rv text-eyebrow text-ink/60">
                The artist · {artist.discipline} · {artist.city}
              </p>
              <p className="rv mt-3 font-display text-3xl" style={D(100)}>
                {artist.name}
              </p>
              <p className="rv mt-3 max-w-2xl text-ink/70" style={D(180)}>
                {artist.bio} {artist.yearsPractising} years at the craft.
              </p>
            </div>
            <div className="rv-fade" style={D(300)}>
              <Button href={`/artists/${artist.slug}`} variant="outline">
                Visit {artist.name.replace(/^Ustad\s+/i, "").split(" ")[0]}
                &rsquo;s studio <span className="nudge">→</span>
              </Button>
            </div>
          </InView>
        </Container>
      </section>

      {/* 4 · Related */}
      <section className="py-24 lg:py-32">
        <Container>
          <SectionIntro
            eyebrow="Keep looking"
            title="You may also love"
            action={{ label: "Explore all artwork", href: "/explore" }}
          />
          <ArtworkRow artworks={related} />
        </Container>
      </section>

      {/* 5 · Reviews */}
      <section className="bg-paper-deep py-24 lg:py-32">
        <Container>
          <SectionIntro
            eyebrow="Reviews"
            title={reviews.length ? "What collectors say" : "No reviews yet"}
          >
            {reviews.length
              ? `${(reviews.reduce((t, r) => t + r.rating, 0) / reviews.length).toFixed(1)} out of 5 from ${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}. Only buyers whose piece was delivered can review.`
              : "Reviews appear here from verified buyers once this piece finds a home."}
          </SectionIntro>
          {reviews.length > 0 && (
            <InView className="rv-stagger grid gap-6 md:grid-cols-2">
              {reviews.map((r) => (
                <figure key={r.id} className="rounded-[2px] bg-paper p-7">
                  <Stars rating={r.rating} />
                  <blockquote className="mt-4 font-display text-xl leading-snug">
                    &ldquo;{r.text}&rdquo;
                  </blockquote>
                  <figcaption className="mt-5 text-sm text-ink/60">
                    {r.name}, {r.city} ·{" "}
                    {new Date(r.date + "T12:00:00Z").toLocaleDateString(
                      "en-GB",
                      {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      },
                    )}
                  </figcaption>
                  {r.photo && (
                    <a
                      href={r.photo}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 block w-32 rounded-[2px] bg-mat-ivory p-1.5"
                      aria-label={`Photo from ${r.name} (opens full size)`}
                    >
                      <span className="relative block aspect-square">
                        <Image src={r.photo} alt="" fill sizes="128px" className="object-contain" />
                      </span>
                    </a>
                  )}
                  {r.reply && (
                    <div className="mt-5 border-l-2 border-ink/15 pl-4 text-sm">
                      <p className="font-semibold">Reply from {artist.name}</p>
                      <p className="mt-1 leading-relaxed text-ink/70">{r.reply}</p>
                    </div>
                  )}
                </figure>
              ))}
            </InView>
          )}
        </Container>
      </section>
    </>
  );
}
