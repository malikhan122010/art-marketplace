import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ArtworkCard } from "@/components/artwork/ArtworkCard";
import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import { PriceTag } from "@/components/artwork/PriceTag";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { washFromPalette } from "@/lib/color";
import { getArtworks } from "@/lib/data/artworks";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import { nastaliq } from "./fonts";
import { CityDemo } from "./CityDemo";
import { DialogDemo } from "./DialogDemo";
import { SizeDemo } from "./SizeDemo";
import { MatPicker } from "./MatPicker";
import {
  StudioPreview,
  studioTexture,
} from "@/components/studio/StudioPreview";

export const metadata: Metadata = {
  title: "Design System",
  robots: { index: false },
};

/* ---------- reference data shown on this page ---------- */

const pigments = [
  {
    name: "Saffron",
    token: "saffron",
    hex: "#E9A23B",
    note: "Zafran — truck art, spice markets. Our warm signature.",
  },
  {
    name: "Mughal Rose",
    token: "rose",
    hex: "#D4607A",
    note: "Miniature paintings, gardens, celebration.",
  },
  {
    name: "Multani",
    token: "multani",
    hex: "#1E8C8A",
    note: "Blue-pottery turquoise from Multan.",
  },
  {
    name: "Ajrak Indigo",
    token: "indigo",
    hex: "#24306A",
    note: "Deep, trustworthy. Night sections, links.",
  },
  {
    name: "Madder",
    token: "madder",
    hex: "#A3302A",
    note: "Ajrak red. Used sparingly, for emphasis.",
  },
  {
    name: "Henna",
    token: "henna",
    hex: "#B8612F",
    note: "Mehndi and terracotta. Crafts & clay.",
  },
  {
    name: "Pista",
    token: "pista",
    hex: "#93B37C",
    note: "Pistachio. Fresh, calm accents.",
  },
];

const neutrals = [
  { name: "Ink", cls: "bg-ink", hex: "#16130F", dark: true },
  { name: "Ink soft", cls: "bg-ink-soft", hex: "#4A443C", dark: true },
  { name: "Paper", cls: "bg-paper", hex: "#F7F2E9" },
  { name: "Paper deep", cls: "bg-paper-deep", hex: "#EEE6D8" },
  { name: "Mat ivory", cls: "bg-mat-ivory", hex: "#FBF8F3" },
  { name: "Mat stone", cls: "bg-mat-stone", hex: "#E4DED3" },
  { name: "Mat charcoal", cls: "bg-mat-charcoal", hex: "#1F1D1B", dark: true },
];

const washes = [
  {
    cls: "wash-hunza-dawn",
    name: "Hunza Dawn",
    use: "Homepage hero, celebrations",
  },
  { cls: "wash-multan-tile", name: "Multan Tile", use: "Explore, categories" },
  {
    cls: "wash-henna-clay",
    name: "Henna & Clay",
    use: "Crafts, artist stories",
  },
  {
    cls: "wash-pista-garden",
    name: "Pista Garden",
    use: "Custom artwork, sell page",
  },
  {
    cls: "wash-atelier",
    name: "Artist's Atelier",
    use: "Sell page hero (saffron + indigo)",
  },
  {
    cls: "wash-truck-night",
    name: "Truck-art Night",
    use: "Closing sections, footer",
    dark: true,
  },
];

const studios = [
  {
    key: "paintings",
    name: "Paintings",
    feel: "An artist's colourful workspace: layered pigment washes, brushstrokes, canvas weave",
    art: 0,
  },
  {
    key: "sketches",
    name: "Sketches",
    feel: "Graphite greys, paper grain, pencil-line reveals",
    art: 1,
  },
  {
    key: "manga",
    name: "Manga & Anime",
    feel: "Ink and halftone, one hot accent, panel cuts",
    art: 2,
  },
  {
    key: "sculpture",
    name: "Sculpture & Figures",
    feel: "Sandstone, clay & plaster, one overhead spotlight, work shown on a plinth",
    art: 5,
  },
  {
    key: "truck-art",
    name: "Truck Art",
    feel: "Truck-art blue, ornamental border band, painted flowers: celebratory and Pakistani",
    art: 6,
  },
  {
    key: "crafts",
    name: "Handmade Crafts",
    feel: "Linen & jute, terracotta clay, an indigo running stitch: calm, tactile, made by hand",
    art: 13,
  },
] as const;

const toc = [
  ["colour", "Colour"],
  ["washes", "Paint washes"],
  ["type", "Typography"],
  ["mats", "Mats"],
  ["artwork", "Artwork display"],
  ["surroundings", "Surroundings"],
  ["studios", "Studios"],
  ["components", "Components"],
  ["motion", "Motion"],
  ["decide", "Decided"],
] as const;

/* ---------- small layout helpers ---------- */

function Section({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("scroll-mt-20 py-24 lg:py-36", className)}>
      <Container>{children}</Container>
    </section>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="mt-6 max-w-2xl border-l-2 border-saffron pl-4 text-[0.9375rem] leading-relaxed text-ink/65">
      {children}
    </p>
  );
}

/* ---------- the page ---------- */

export default async function StyleguidePage() {
  const artworks = await getArtworks();
  const [dawn, sketch, ronin, walnut, indus, clay] = artworks;

  return (
    <main>
      {/* Top bar */}
      <div className="sticky top-0 z-50 border-b border-ink/10 bg-paper/85 backdrop-blur-md">
        <Container className="flex h-14 items-center justify-between gap-6">
          <p className="font-display text-lg tracking-tight">
            {site.name}
            <span className="ml-3 font-sans text-xs font-semibold tracking-[0.14em] text-ink/45 uppercase">
              Design system · draft
            </span>
          </p>
          <nav
            aria-label="Styleguide sections"
            className="hidden gap-5 text-[0.8125rem] font-semibold text-ink/60 xl:flex"
          >
            {toc.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="transition-colors hover:text-ink"
              >
                {label}
              </a>
            ))}
          </nav>
        </Container>
      </div>

      {/* 1. HERO */}
      <header className="wash-hunza-dawn texture-grain overflow-hidden">
        <Container className="grid items-center gap-14 py-20 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-32">
          <div>
            <p className="text-eyebrow text-ink/60">
              Stage 1 · Visual language for review
            </p>
            <h1 className="text-display-2xl mt-6 text-balance">
              A world of colour, where the{" "}
              <em className="font-normal italic">art</em> speaks first.
            </h1>
            <p className="text-lead mt-8 max-w-xl text-ink/75">
              Colour lives in the spaces between the art: washes, textures and
              accents inspired by Pakistani colour traditions. Every artwork
              rests on a calm neutral mat, so it always looks exactly as the
              artist made it.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Button href="#artwork" size="lg">
                See artwork display
              </Button>
              <Button href="#decide" variant="outline" size="lg">
                Agreed direction
              </Button>
            </div>
          </div>
          <div className="mx-auto w-full max-w-md lg:max-w-none">
            <ArtworkFrame
              image={dawn.image}
              mat="ivory"
              eager
              sizes="(min-width: 1024px) 40vw, 90vw"
            />
            <p className="mt-4 text-sm text-ink/60">
              <span className="font-display text-base text-ink italic">
                {dawn.title}
              </span>{" "}
              — {dawn.artist.name}, {dawn.artist.city}
            </p>
          </div>
        </Container>
      </header>

      {/* 2. COLOUR */}
      <Section id="colour">
        <SectionHeading
          eyebrow="01 · Colour"
          title="Seven pigments, plenty of calm"
        >
          Our pigments are named after colours you find across Pakistan: in
          truck art, Multani pottery, Ajrak and mehndi. They appear in
          backgrounds and accents. The art itself is never recoloured.
        </SectionHeading>

        <Stagger className="mt-16 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-7">
          {pigments.map((p) => (
            <StaggerItem key={p.token}>
              <div
                className="aspect-[3/4] rounded-[2px] texture-grain"
                style={{ background: p.hex }}
              />
              <p className="mt-4 font-display text-lg leading-tight">
                {p.name}
              </p>
              <p className="mt-1 font-mono text-xs text-ink/50">{p.hex}</p>
              <p className="mt-2 text-[0.8125rem] leading-snug text-ink/60">
                {p.note}
              </p>
            </StaggerItem>
          ))}
        </Stagger>

        <h3 className="text-eyebrow mt-20 text-ink/55">Neutrals & mats</h3>
        <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[2px] border border-ink/10 bg-ink/10 sm:grid-cols-4 lg:grid-cols-7">
          {neutrals.map((n) => (
            <div
              key={n.name}
              className={cn(
                "flex h-32 flex-col justify-end p-4",
                n.cls,
                n.dark && "text-paper",
              )}
            >
              <p className="text-sm font-semibold">{n.name}</p>
              <p className="font-mono text-xs opacity-60">{n.hex}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* 3. WASHES */}
      <Section id="washes" className="bg-paper-deep">
        <SectionHeading
          eyebrow="02 · Paint washes"
          title="Colour that feels mixed by hand"
        >
          Soft, layered gradients with a fine grain, like pigment blooming on
          wet paper. Each page section uses a different wash, so the site never
          repeats the same colours everywhere.
        </SectionHeading>
        <div className="mt-16 grid gap-5 md:grid-cols-2 lg:grid-cols-5">
          {washes.map((w, i) => (
            <Reveal key={w.cls} delay={i * 0.06}>
              <div
                className={cn(
                  "texture-grain flex aspect-[4/5] flex-col justify-end rounded-[2px] p-6 lg:aspect-[3/5]",
                  w.cls,
                )}
              >
                <p className="font-display text-2xl leading-tight">{w.name}</p>
                <p
                  className={cn(
                    "mt-2 text-sm",
                    w.dark ? "text-paper/70" : "text-ink/65",
                  )}
                >
                  {w.use}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* 4. TYPOGRAPHY */}
      <Section id="type">
        <SectionHeading eyebrow="03 · Typography" title="An editorial voice">
          A characterful serif for headings (like a gallery catalogue) paired
          with a clean, modern sans for reading, prices and buttons. Sizes grow
          smoothly from phone to large screen.
        </SectionHeading>

        <div className="mt-16 grid gap-16 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-8 border-t border-ink/10 pt-10">
            <p className="text-display-2xl">Masterpieces</p>
            <p className="text-display-xl">Featured this week</p>
            <p className="text-display-lg">Every piece has a story</p>
            <p className="text-display-md">Walnut Jharokha Panel, Chiniot</p>
            <p className="text-lead max-w-xl text-ink/75">
              Body text is set in Manrope, a clean, highly legible sans for
              descriptions, artist stories and every detail a buyer needs to
              feel confident.
            </p>
            <p className="text-eyebrow text-ink/55">Eyebrow · section label</p>
          </div>
          <dl className="space-y-6 border-t border-ink/10 pt-10 text-[0.9375rem]">
            <div>
              <dt className="text-eyebrow text-ink/50">Display</dt>
              <dd className="mt-2 font-display text-3xl">Fraunces</dd>
              <dd className="mt-1 text-ink/60">
                Soft, warm serif with a hand-made quality. Has an expressive
                italic.
              </dd>
            </div>
            <div>
              <dt className="text-eyebrow text-ink/50">Text & interface</dt>
              <dd className="mt-2 text-3xl font-semibold tracking-tight">
                Manrope
              </dd>
              <dd className="mt-1 text-ink/60">
                Geometric and modern. Numbers are clear for prices: Rs 145,000.
              </dd>
            </div>
            <div>
              <dt className="text-eyebrow text-ink/50">
                Urdu (later, decision D3)
              </dt>
              <dd
                className={cn(
                  "mt-3 text-3xl leading-[2.2] text-ink",
                  nastaliq.className,
                )}
                dir="rtl"
                lang="ur"
              >
                آپ کا فن دیکھے جانے کا حقدار ہے
              </dd>
              <dd className="mt-1 text-ink/60">
                Noto Nastaliq Urdu. The layout is already right-to-left safe.
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-24 grid gap-px overflow-hidden rounded-[2px] border border-ink/10 bg-ink/10 md:grid-cols-2">
          <div className="bg-paper p-8 lg:p-12">
            <p className="text-eyebrow text-ink/50">Headline in use</p>
            <p className="mt-6 font-display text-5xl leading-[1.02] tracking-[-0.02em] lg:text-6xl">
              Your art deserves <em>to be seen</em>
            </p>
          </div>
          <div className="bg-paper p-8 lg:p-12">
            <p className="text-eyebrow text-ink/50">Detail text in use</p>
            <p className="mt-6 text-2xl font-semibold tracking-tight">
              Hand-carved walnut · Rs 145,000
            </p>
            <p className="mt-3 max-w-md text-[0.9375rem] leading-relaxed text-ink/70">
              Carved over six weeks by Ustad Karim Bakhsh in Chiniot, using
              techniques passed down three generations.
            </p>
          </div>
        </div>
      </Section>

      {/* 5. MATS */}
      <Section id="mats" className="bg-paper-deep">
        <SectionHeading
          eyebrow="04 · The mat"
          title="A quiet space between the art and the colour"
        >
          Every artwork sits on a neutral mat. It is the rule that lets us use
          bold colour across the site without ever changing how a piece looks.
          Try it:
        </SectionHeading>
        <div className="mt-16">
          <MatPicker artworks={[sketch, dawn, walnut, ronin]} />
        </div>
      </Section>

      {/* Mat rule proof: B&W sketch in the most colourful section */}
      <section className="wash-truck-night texture-grain py-24 lg:py-32">
        <Container className="grid items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <div>
            <p className="text-eyebrow text-paper/60">The mat rule, tested</p>
            <h2 className="text-display-lg mt-5 text-balance">
              A pencil sketch in our most colourful section
            </h2>
            <p className="text-lead mt-6 max-w-lg text-paper/75">
              Even surrounded by saffron, rose and indigo, the graphite stays
              graphite and the paper stays paper. The mat protects it.
            </p>
          </div>
          <ArtworkFrame image={sketch.image} mat="ivory" stageRatio={5 / 4} />
        </Container>
      </section>

      {/* 6. ARTWORK DISPLAY */}
      <Section id="artwork">
        <SectionHeading
          eyebrow="05 · Artwork display"
          title="Three large works, side by side"
        >
          This is how Featured, Trending and Recently Added rows will look on
          desktop (two across on tablet, one on phones). Every piece has a
          different shape. Nothing is cropped: each one hangs at its true
          proportions inside the same wall space, so rows stay aligned. Hover to
          see the gentle lift.
        </SectionHeading>
        <Stagger className="mt-16 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
          {[dawn, walnut, ronin, indus, sketch, clay].map((a) => (
            <StaggerItem key={a.id}>
              <ArtworkCard artwork={a} />
            </StaggerItem>
          ))}
        </Stagger>
        <Note>
          The title, artist, city, medium, size and price form a &ldquo;museum
          label&rdquo; beneath each piece. Nothing is placed on top of the art.
          The whole card is clickable (it will open the artwork page in Stage
          5).
        </Note>
      </Section>

      {/* 7. COMPLEMENTARY SURROUNDINGS */}
      <Section id="surroundings" className="bg-paper-deep">
        <SectionHeading
          eyebrow="06 · Surroundings"
          title="Surroundings that answer the artwork"
        >
          When an artist uploads a piece, we pick out its main colours and use
          them to softly tint the space around it on the artwork page. Colourful
          art gets a matching glow. Monochrome art (like the sketch below)
          automatically gets calm, neutral surroundings.
        </SectionHeading>
        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {[dawn, sketch, walnut].map((a) => (
            <Reveal key={a.id}>
              <div
                className="texture-grain rounded-[2px] p-8 lg:p-10"
                style={{ background: washFromPalette(a.palette) }}
              >
                <ArtworkFrame image={a.image} mat={a.mat} stageRatio={1} />
                <div className="mt-6 flex items-center justify-between">
                  <p className="font-display text-xl">{a.title}</p>
                  <div className="flex gap-1.5">
                    {a.palette.map((c) => (
                      <span
                        key={c}
                        className="size-4 rounded-full border border-ink/15"
                        style={{ background: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <Note>Approved. Artwork pages will use this from Stage 5.</Note>
      </Section>

      {/* 8. STUDIOS */}
      <Section id="studios">
        <SectionHeading
          eyebrow="07 · Studios"
          title="Each category, its own studio"
        >
          Entering a category should feel like walking into a different
          artist&rsquo;s studio. Here are their palettes and textures. Each
          studio&rsquo;s signature animation comes in Stage 4.
        </SectionHeading>
        <div className="mt-16 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {studios.map((s, i) => (
            <Reveal key={s.key} delay={i * 0.06}>
              <div
                data-studio={s.key}
                className={cn(
                  "flex h-full flex-col rounded-[2px] bg-studio-bg p-6 text-studio-ink",
                  studioTexture[s.key],
                )}
              >
                <p className="text-eyebrow text-studio-muted">Studio</p>
                <p className="mt-3 font-display text-[1.75rem] leading-[1.05]">
                  {s.name}
                </p>
                <span className="mt-4 block h-[3px] w-10 bg-studio-accent" />
                <div className="mt-6">
                  <StudioPreview
                    studio={s.key}
                    artwork={artworks[s.art]}
                    stageRatio={4 / 5}
                    sizes="(min-width: 1024px) 28vw, 45vw"
                  />
                </div>
                <p
                  className={cn(
                    "mt-auto pt-5 text-sm leading-snug text-studio-muted",
                    s.key === "truck-art" && "pr-20",
                  )}
                >
                  {s.feel}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* 9. COMPONENTS */}
      <Section id="components" className="bg-paper-deep">
        <SectionHeading
          eyebrow="08 · Components"
          title="Buttons, labels & prices"
        />
        <div className="mt-14 grid gap-12 lg:grid-cols-3">
          <div className="space-y-6">
            <h3 className="text-eyebrow text-ink/55">Buttons</h3>
            <div className="flex flex-wrap items-center gap-4">
              <Button>Add to Cart</Button>
              <Button variant="accent">Sell Your Artwork</Button>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <Button variant="outline">Add to Wishlist</Button>
              <Button variant="ghost">View artist profile</Button>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Button size="lg">Buy Now</Button>
              <Button size="lg" disabled>
                Sold
              </Button>
            </div>
          </div>
          <div className="space-y-6">
            <h3 className="text-eyebrow text-ink/55">Badges</h3>
            <div className="flex flex-wrap gap-2">
              <Badge>Original</Badge>
              <Badge tone="success">Cash on Delivery</Badge>
              <Badge tone="accent">Custom orders open</Badge>
              <Badge>Verified artist</Badge>
              <Badge>Ships from Lahore</Badge>
            </div>
          </div>
          <div className="space-y-6">
            <h3 className="text-eyebrow text-ink/55">Prices</h3>
            <div className="space-y-3">
              <PriceTag amount={18500} className="block text-xl" />
              <PriceTag amount={145000} className="block text-3xl" />
              <p className="text-sm text-ink/55">
                Stored as whole rupees. Shipping is always shown separately.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-16 space-y-6">
          <h3 className="text-eyebrow text-ink/55">
            City picker (artist application)
          </h3>
          <p className="max-w-xl text-sm text-ink/60">
            Type to search Pakistani cities with their province; arrow keys and
            Enter, or tap. Places not on the list can still be used as typed.
          </p>
          <CityDemo />
        </div>
        <div className="mt-16 space-y-6">
          <h3 className="text-eyebrow text-ink/55">Confirmation dialog</h3>
          <p className="max-w-xl text-sm text-ink/60">
            For serious, final actions (like rejecting an application). Cancel
            is focused first; Escape or the backdrop cancels.
          </p>
          <DialogDemo />
        </div>
        <div className="mt-16 space-y-6">
          <h3 className="text-eyebrow text-ink/55">Artwork size</h3>
          <SizeDemo />
        </div>
      </Section>

      {/* 10. MOTION */}
      <Section id="motion">
        <SectionHeading
          eyebrow="09 · Motion"
          title="Movement that serves the art"
        >
          You&rsquo;ve already seen our motion style while scrolling this page:
          sections rise gently into place once, then stay still.
        </SectionHeading>
        <div className="mt-14 grid gap-px overflow-hidden rounded-[2px] border border-ink/10 bg-ink/10 md:grid-cols-2 lg:grid-cols-4">
          {[
            [
              "Purposeful",
              "About three meaningful animations per category page. Nothing loops around artwork.",
            ],
            [
              "Quick",
              "Page transitions 400–700ms. Hovers 300–700ms with a soft, confident ease.",
            ],
            [
              "Smooth",
              "Only position and opacity animate, which keeps it smooth even on budget phones.",
            ],
            [
              "Respectful",
              "If a visitor's device asks for reduced motion, everything simply fades or appears.",
            ],
          ].map(([t, d]) => (
            <div key={t} className="bg-paper p-8">
              <p className="font-display text-2xl">{t}</p>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/65">
                {d}
              </p>
            </div>
          ))}
        </div>
      </Section>

      {/* 11. DECISIONS */}
      <section
        id="decide"
        className="wash-pista-garden texture-grain scroll-mt-20 py-24 lg:py-36"
      >
        <Container>
          <SectionHeading
            eyebrow="10 · Decided"
            title="The direction we agreed"
          />
          <ol className="mt-14 grid gap-6 lg:grid-cols-3">
            {[
              [
                "Fonts",
                "Fraunces for headings, Manrope for body text, prices and buttons.",
              ],
              [
                "Surroundings",
                "Artwork pages are softly tinted with each piece's own colours; monochrome art stays neutral.",
              ],
              [
                "Colour balance",
                "A different colour combination in each section, alternating with calm off-white space. Never overly colourful, always readable: a gallery, not a shop.",
              ],
            ].map(([t, d], i) => (
              <li
                key={t}
                className="rounded-[2px] bg-paper/80 p-8 backdrop-blur-sm"
              >
                <p className="font-display text-5xl text-ink/25">{i + 1}</p>
                <p className="mt-4 font-display text-2xl">{t}</p>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/70">
                  {d}
                </p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <footer className="py-10">
        <Container className="flex flex-wrap justify-between gap-4 text-sm text-ink/50">
          <p>{site.name} (placeholder name) · Design system draft, Stage 1</p>
          <p>All artwork on this page is placeholder art made for review.</p>
        </Container>
      </footer>
    </main>
  );
}
