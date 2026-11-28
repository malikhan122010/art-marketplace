import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { ArtworkRow } from "@/components/artwork/ArtworkRow";
import { firstName, Monogram } from "@/components/artist/Monogram";
import { InView } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Words } from "@/components/motion/Words";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionIntro } from "@/components/ui/SectionIntro";
import { washFromPalette } from "@/lib/color";
import { getArtistBySlug, getArtistReviews, getArtists } from "@/lib/data/artworks";

/* ARTIST PROFILE — the artist's story and everything they have on the wall. */

/*
  These pages read their address (the slug) at the top, so they can't share one
  general "instant" frame. Let them load as whole pages (still pre-built and
  cached). Without this, background refreshes failed with a white screen.
*/
export const instant = false;

export async function generateStaticParams() {
  const all = await getArtists();
  return all.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/artists/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const artist = await getArtistBySlug(slug);
  if (!artist) return {};
  const description = `${artist.discipline} from ${artist.city}. ${artist.bio}`.replace(/\s+/g, " ").trim().slice(0, 158);
  return {
    title: `${artist.name}, ${artist.discipline}`,
    description,
    alternates: { canonical: `/artists/${slug}` },
    openGraph: { title: artist.name, description, url: `/artists/${slug}` },
  };
}

const D = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export default async function ArtistPage({
  params,
}: PageProps<"/artists/[slug]">) {
  const { slug } = await params;
  const [artist, reviews] = await Promise.all([getArtistBySlug(slug), getArtistReviews(slug)]);
  if (!artist) notFound();
  const avg = reviews.length ? reviews.reduce((t, r) => t + r.rating, 0) / reviews.length : 0;
  const palette = artist.works[0]?.palette ?? ["#e9a23b", "#d4607a", "#1e8c8a"];

  return (
    <>
      <InView
        as="section"
        threshold={0}
        className="texture-grain"
        style={{ background: washFromPalette(palette, 0.3) }}
      >
        <Container className="py-16 lg:py-24">
          <TransitionLink
            href="/artists"
            transition={{ label: "Artists" }}
            className="rv-fade text-sm text-ink/60 hover:text-ink"
          >
            ← All artists
          </TransitionLink>
          <div className="mt-10 flex flex-col gap-8 sm:flex-row sm:items-center sm:gap-10">
            <Monogram
              name={artist.name}
              src={artist.avatar}
              className="rv-pop size-28 text-4xl lg:size-36 lg:text-5xl"
            />
            <div>
              <p className="rv text-eyebrow text-ink/60" style={D(120)}>
                {artist.discipline} · {artist.city} · {artist.yearsPractising}{" "}
                years at the craft
              </p>
              <h1
                aria-label={artist.name}
                className="rv-words text-display-xl mt-4"
                style={D(180)}
              >
                <Words text={artist.name} />
              </h1>
              <div className="rv mt-5 flex flex-wrap gap-2" style={D(450)}>
                <Badge tone="success">
                  <BadgeCheck size={13} /> Verified artist
                </Badge>
                {artist.customOrders ? (
                  <Badge tone="accent">
                    Custom orders open · {artist.commissionTime}
                  </Badge>
                ) : (
                  <Badge>Not taking commissions right now</Badge>
                )}
              </div>
            </div>
          </div>
          <p
            className="rv text-lead mt-10 max-w-3xl text-ink/80"
            style={D(520)}
          >
            {artist.bio}
          </p>
          {artist.customOrders && (
            <div className="rv-fade mt-8" style={D(620)}>
              <Button href={`/custom/new?artist=${artist.slug}`} size="lg">
                Commission {firstName(artist.name)}{" "}
                <span className="nudge">→</span>
              </Button>
            </div>
          )}
        </Container>
      </InView>

      <section className="py-24 lg:py-32">
        <Container>
          {artist.works.length > 0 ? (
            <>
              <SectionIntro
                eyebrow="On the wall"
                title={
                  artist.works.length === 1
                    ? "One work available"
                    : `${artist.works.length} works available`
                }
              />
              <ArtworkRow artworks={artist.works} />
            </>
          ) : (
            // a newly approved artist, before their first piece is approved
            <SectionIntro
              eyebrow="New to the gallery"
              title="First works coming soon"
            >
              {artist.name.split(" ")[0]} has just joined. Their first pieces
              will appear here once they&rsquo;re on the wall.
            </SectionIntro>
          )}
        </Container>
      </section>

      {reviews.length > 0 && (
        <section className="bg-paper-deep py-24 lg:py-32">
          <Container>
            <SectionIntro eyebrow="Reviews" title="What collectors say">
              {avg.toFixed(1)} out of 5 from {reviews.length} {reviews.length === 1 ? "review" : "reviews"} by
              buyers whose pieces were delivered.
            </SectionIntro>
            <InView className="rv-stagger grid gap-6 md:grid-cols-2">
              {reviews.slice(0, 4).map((r) => (
                <figure key={r.id} className="rounded-[2px] bg-paper p-7">
                  <p className="text-[#c98a1b]" aria-label={`${r.rating} out of 5 stars`}>
                    {"★".repeat(r.rating)}
                    <span className="text-ink/15">{"★".repeat(5 - r.rating)}</span>
                  </p>
                  <blockquote className="mt-4 font-display text-xl leading-snug">&ldquo;{r.text}&rdquo;</blockquote>
                  <figcaption className="mt-5 text-sm text-ink/60">
                    {r.name}
                    {r.city ? `, ${r.city}` : ""} · on{" "}
                    <TransitionLink
                      href={`/artwork/${r.artwork.slug}`}
                      transition={{ label: r.artwork.title, variant: "artwork" }}
                      className="italic underline-offset-4 hover:underline"
                    >
                      {r.artwork.title}
                    </TransitionLink>
                  </figcaption>
                  {r.reply && (
                    <div className="mt-5 border-l-2 border-ink/15 pl-4 text-sm">
                      <p className="font-semibold">Reply from {artist.name}</p>
                      <p className="mt-1 leading-relaxed text-ink/70">{r.reply}</p>
                    </div>
                  )}
                </figure>
              ))}
            </InView>
          </Container>
        </section>
      )}
    </>
  );
}
