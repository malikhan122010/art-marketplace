import type { ArtistStory, Category } from "@/lib/types";

/* SAMPLE DATA — categories and fictional artist stories (until Stage 7). */

export const sampleCategories: Category[] = [
  {
    slug: "paintings",
    name: "Paintings",
    blurb: "Oil, acrylic and watercolour, straight from the easel",
    studio: "paintings",
    coverArtworkId: "a1",
    headline: "Colour, straight from the easel",
    intro:
      "Oil, acrylic, watercolour and gouache by painters across Pakistan, from northern landscapes to city nights and pure abstraction. Every canvas here is an original, signed by the hand that made it.",
    notes: [
      { title: "The surface", text: "Look closely at the brushwork in the detail photos: texture tells you how the paint was laid down." },
      { title: "Size in the room", text: "Check the dimensions against your wall. Large works change a whole space." },
      { title: "Framing", text: "Many works arrive stretched and ready to hang; the listing says if a frame is included." },
    ],
  },
  {
    slug: "sketches",
    name: "Sketches",
    blurb: "Graphite, charcoal and ink on paper",
    studio: "sketches",
    coverArtworkId: "a9",
    headline: "Graphite, charcoal and quiet lines",
    intro:
      "Drawings in pencil, charcoal and ink: studies, portraits and city sketches where every line shows the artist's hand. Intimate works that reward a closer look.",
    notes: [
      { title: "Paper matters", text: "Heavier, acid-free paper keeps a drawing crisp for decades. The materials list says which was used." },
      { title: "Under glass", text: "Graphite and charcoal smudge easily, so frame drawings behind glass." },
      { title: "Soft light", text: "Keep drawings out of direct sun to protect the paper's tone." },
    ],
  },
  {
    slug: "woodwork",
    name: "Woodwork",
    blurb: "Carving traditions from Chiniot to Swat",
    studio: "woodwork",
    coverArtworkId: "a4",
    headline: "Carved by hand, built to last generations",
    intro:
      "Walnut, sheesham and deodar shaped by carvers from Chiniot to Swat, with techniques passed down through families of craftsmen. Panels, boxes and furniture with real weight and warmth.",
    notes: [
      { title: "The wood", text: "Walnut and sheesham are dense and age beautifully; the listing names the timber." },
      { title: "Depth of carving", text: "Deeper, cleaner cuts take longer. Look at the side-lit detail photos." },
      { title: "Care", text: "A light wax once a year keeps carved wood glowing." },
    ],
  },
  {
    slug: "manga",
    name: "Manga & Anime",
    blurb: "Panels, prints and original character art",
    studio: "manga",
    coverArtworkId: "a3",
    headline: "Panels, prints and original characters",
    intro:
      "Original manga pages, anime-inspired illustration and signed prints by Pakistani artists, mixing Japanese styles with stories from home.",
    notes: [
      { title: "Original or print", text: "Original inked pages are one of a kind; giclée prints are signed and limited. Each listing says which." },
      { title: "Screentone & ink", text: "On originals, look for hand-applied tone and correction marks: signs of real process." },
      { title: "Commissions", text: "Many artists here draw custom characters. Look for the “Custom orders open” label." },
    ],
  },
  {
    slug: "sculpture",
    name: "Sculpture & Figures",
    blurb: "Clay, stone, resin and cast figures",
    studio: "sculpture",
    coverArtworkId: "a6",
    headline: "Form, weight and light",
    intro: "Clay, terracotta, stone, resin and cast figures, made to be walked around and seen from every side.",
    notes: [
      { title: "Every side", text: "Check the listing's turnaround photos: sculpture should hold up from all angles." },
      { title: "Weight & base", text: "Heavier pieces need a stable surface; the listing gives the weight." },
      { title: "Light", text: "A single light from above or the side brings out the form best." },
    ],
  },
  {
    slug: "crafts",
    name: "Truck Art & Crafts",
    blurb: "Truck art, resin, standees and more",
    studio: "crafts",
    coverArtworkId: "a7",
    headline: "Truck art, resin and things made with joy",
    intro:
      "Hand-painted truck-art panels, resin pieces, cardboard standees and more: celebratory work rooted in Pakistan's living craft traditions.",
    notes: [
      { title: "Hand-painted", text: "Real truck art is painted freehand; tiny variations in the florals are a sign of the maker's hand." },
      { title: "Made to use", text: "Trays and boxes are made for everyday life. Care notes come with each piece." },
      { title: "Personal touches", text: "Many makers add names or dates on request. Ask through a custom order." },
    ],
  },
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
