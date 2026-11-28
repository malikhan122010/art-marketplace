import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrowseGrid } from "@/components/browse/BrowseGrid";
import { ArrowRight } from "lucide-react";
import { ArtworkRow } from "@/components/artwork/ArtworkRow";
import { InView, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { StudioHero } from "@/components/studio/StudioHero";
import { StudioMark } from "@/components/studio/StudioPreview";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionIntro } from "@/components/ui/SectionIntro";
import { getBrowseItems, getBrowseOptions, getCategories, getCategoryBySlug } from "@/lib/data/artworks";
import { studioTexture } from "@/lib/studios";
import { cn } from "@/lib/cn";

/*
  CATEGORY STUDIO PAGE  (BLUEPRINT §3.3, §6.2–6.3)
  Every category is a different studio: the whole page takes that studio's
  palette and texture (data-studio), and has about three animation moments:
    1. the studio's signature page transition on arrival (TransitionProvider)
    2. the studio's hero signature effect (StudioSignature)
    3. artwork entering one after another as you scroll
*/

// All six studios are known ahead of time, so every page is pre-built.
/*
  These pages read their address (the slug) at the top, so they can't share one
  general "instant" frame. Let them load as whole pages (still pre-built and
  cached). Without this, background refreshes failed with a white screen.
*/
export const instant = false;

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryBySlug(slug);
  if (!data) return {};
  return {
    title: `${data.category.name} by Pakistani artists`,
    description: data.category.intro.slice(0, 158),
    alternates: { canonical: `/category/${slug}` },
    openGraph: { title: data.category.name, description: data.category.intro.slice(0, 158), url: `/category/${slug}` },
  };
}

export default async function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const data = await getCategoryBySlug(slug);
  if (!data) notFound();
  const { category, artworks, next } = data;
  const [allItems, options] = await Promise.all([getBrowseItems(), getBrowseOptions()]);
  const browseItems = allItems.filter((a) => a.category === category.slug);

  return (
    <div data-studio={category.studio} className="bg-studio-bg text-studio-ink">
      <StudioHero category={category} count={artworks.length} />

      {/* 2 · The works */}
      <section className="py-24 lg:py-32">
        <Container>
          <SectionIntro
            eyebrow="In the studio"
            title={artworks.length === 1 ? "One work on the wall" : `${artworks.length} works on the wall`}
            action={{ label: "Explore all artwork", href: "/explore" }}
          >
            Every piece is an original, sold directly by the artist who made it.
          </SectionIntro>
          {/* Filters & sorting, already set to this studio (BLUEPRINT §4b) */}
          <Suspense fallback={<ArtworkRow artworks={artworks} />}>
            <BrowseGrid items={browseItems} options={options} lockedCategory={category.slug} />
          </Suspense>

          <InView className="rv-fade mt-20 rounded-[2px] border border-current/15 p-8 text-center lg:p-10">
            <p className="font-display text-2xl">More work is arriving</p>
            <p className="mx-auto mt-2 max-w-lg text-[0.9375rem] text-studio-muted">
              New artists join this studio every week. Looking for something specific? Commission a piece made for you.
            </p>
            <div className="mt-6 flex justify-center">
              <Button href="/custom" variant="outline">
                Start a commission <span className="nudge">→</span>
              </Button>
            </div>
          </InView>
        </Container>
      </section>

      {/* 3 · What to look for */}
      <section className="bg-studio-surface py-24 lg:py-32">
        <Container>
          <SectionIntro eyebrow="Collector's notes" title="What to look for" />
          <Stagger className="grid gap-10 md:grid-cols-3 md:gap-8" gap={0.16}>
            {category.notes.map((n, i) => (
              <StaggerItem key={n.title} className="border-t border-current/15 pt-6">
                <p className="font-display text-4xl text-studio-accent">{String(i + 1).padStart(2, "0")}</p>
                <p className="mt-4 font-display text-2xl">{n.title}</p>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-studio-muted">{n.text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      {/* 4 · Continue to the next studio (shown in that studio's colours) */}
      <section data-studio={next.studio} className={cn("bg-studio-bg text-studio-ink", studioTexture[next.studio])}>
        <TransitionLink
          href={`/category/${next.slug}`}
          transition={{ label: next.name, variant: next.studio }}
          className="group block"
        >
          <Container className="flex flex-col gap-6 py-20 sm:flex-row sm:items-end sm:justify-between lg:py-28">
            <InView>
              <p className="rv flex items-center gap-3 text-eyebrow text-studio-muted">
                <StudioMark studio={next.studio} /> Next studio
              </p>
              <p className="rv text-display-xl mt-5" style={{ "--d": "120ms" } as React.CSSProperties}>
                {next.name}
              </p>
              <p className="rv mt-3 text-studio-muted" style={{ "--d": "220ms" } as React.CSSProperties}>
                {next.blurb}
              </p>
            </InView>
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-studio-accent text-white transition-transform duration-500 ease-gallery group-hover:translate-x-2">
              <ArrowRight size={26} strokeWidth={1.6} />
            </span>
          </Container>
        </TransitionLink>
      </section>
    </div>
  );
}
