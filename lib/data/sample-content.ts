import type { ArtistStory, Category } from "@/lib/types";

/* SAMPLE DATA — categories and fictional artist stories (until Stage 7). */

export const sampleCategories: Category[] = [
  { slug: "paintings", name: "Paintings", blurb: "Oil, acrylic and watercolour, straight from the easel", studio: "paintings", coverArtworkId: "a1" },
  { slug: "sketches", name: "Sketches", blurb: "Graphite, charcoal and ink on paper", studio: "sketches", coverArtworkId: "a9" },
  { slug: "woodwork", name: "Woodwork", blurb: "Carving traditions from Chiniot to Swat", studio: "woodwork", coverArtworkId: "a4" },
  { slug: "manga", name: "Manga & Anime", blurb: "Panels, prints and original character art", studio: "manga", coverArtworkId: "a3" },
  { slug: "sculpture", name: "Sculpture & Figures", blurb: "Clay, stone, resin and cast figures", studio: "sculpture", coverArtworkId: "a6" },
  { slug: "crafts", name: "Handmade Crafts", blurb: "Truck art, resin, standees and more", studio: "crafts", coverArtworkId: "a7" },
];

export const sampleArtistStories: ArtistStory[] = [
  {
    slug: "karim-bakhsh",
    name: "Ustad Karim Bakhsh",
    city: "Chiniot",
    discipline: "Master woodcarver",
    quote: "My grandfather taught me that the walnut already knows its pattern. I only help it remember.",
    story:
      "Third-generation carver whose workshop has shaped jharokhas, doors and chests for over sixty years. Each panel takes four to eight weeks, carved entirely by hand.",
    featuredArtworkId: "a4",
    yearsPractising: 34,
  },
  {
    slug: "ayesha-rahman",
    name: "Ayesha Rahman",
    city: "Lahore",
    discipline: "Landscape painter",
    quote: "I paint the north the way it feels at five in the morning: quiet and impossibly bright.",
    story: "NCA graduate who spends every summer in Gilgit-Baltistan, filling sketchbooks that become large canvases back in Lahore.",
    featuredArtworkId: "a1",
    yearsPractising: 9,
  },
  {
    slug: "hamza-siddiqui",
    name: "Hamza Siddiqui",
    city: "Islamabad",
    discipline: "Manga artist",
    quote: "Every panel is a pause in a story. I want people to stop scrolling and stay there.",
    story: "Self-taught illustrator who draws original manga mixing Japanese style with stories from the Margalla Hills.",
    featuredArtworkId: "a3",
    yearsPractising: 6,
  },
];
