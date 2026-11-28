import type { Metadata } from "next";
import Image from "next/image";
import { Monogram } from "@/components/artist/Monogram";
import { InView, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Words } from "@/components/motion/Words";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { getArtists } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Artists",
  description:
    "Meet the verified painters, carvers, sculptors, illustrators and makers selling their work here.",
};

/* ARTISTS DIRECTORY — every verified artist, with a glimpse of their work. */
export default async function ArtistsPage() {
  const artists = await getArtists();

  return (
    <>
      <InView
        as="section"
        threshold={0}
        className="wash-henna-clay texture-grain"
      >
        <Container className="py-20 lg:py-28">
          <p className="rv text-eyebrow text-ink/60">
            {artists.length} verified artists
          </p>
          <h1
            aria-label="The hands behind the work"
            className="rv-words text-display-2xl mt-6 max-w-4xl text-balance"
            style={{ "--d": "100ms" } as React.CSSProperties}
          >
            <Words text="The hands behind the work" />
          </h1>
          <p
            className="rv text-lead mt-8 max-w-2xl text-ink/75"
            style={{ "--d": "500ms" } as React.CSSProperties}
          >
            Painters, carvers, sculptors, illustrators and makers from across
            Pakistan. Every artist is verified by our team before their work
            goes on the wall.
          </p>
        </Container>
      </InView>

      <section className="py-20 lg:py-28">
        <Container>
          <Stagger
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            gap={0.1}
          >
            {artists.map((a) => (
              <StaggerItem key={a.slug}>
                <TransitionLink
                  href={`/artists/${a.slug}`}
                  transition={{ label: a.name }}
                  className="group flex h-full flex-col rounded-[2px] bg-paper-deep p-6 transition-[transform,box-shadow] duration-500 ease-gallery hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgb(22_19_15/0.45)] lg:p-8"
                >
                  <div className="flex items-center gap-4">
                    <Monogram
                      name={a.name}
                      src={a.avatar}
                      className="size-14 text-xl"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-2xl leading-tight">
                        <span className="title-line">{a.name}</span>
                      </p>
                      <p className="mt-1 text-sm text-ink/60">
                        {a.discipline} · {a.city}
                      </p>
                    </div>
                  </div>
                  <p className="mt-5 text-[0.9375rem] leading-relaxed text-ink/70">
                    {a.bio}
                  </p>

                  {/* a glimpse of their work, shown whole on small mats */}
                  <div className="mt-6 grid grid-cols-3 gap-2">
                    {a.works.slice(0, 3).map((w) => (
                      <div
                        key={w.id}
                        className="relative aspect-square bg-mat-ivory p-[10%]"
                      >
                        <div className="relative size-full">
                          <Image
                            src={w.image.src}
                            alt={w.image.alt}
                            fill
                            sizes="120px"
                            className="object-contain"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
                    {a.works.length > 0 ? (
                      <Badge>
                        {a.works.length}{" "}
                        {a.works.length === 1 ? "work" : "works"}
                      </Badge>
                    ) : (
                      <Badge tone="accent">New to the gallery</Badge>
                    )}
                    {a.customOrders && (
                      <Badge tone="accent">Custom orders open</Badge>
                    )}
                  </div>
                </TransitionLink>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>
    </>
  );
}
