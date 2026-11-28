import type { ArtistStory, Category } from "@/lib/types";

/* SAMPLE DATA — the six creative worlds (D21) and fictional artist stories (until Stage 7). */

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
      {
        title: "The surface",
        text: "Look closely at the brushwork in the detail photos: texture tells you how the paint was laid down.",
      },
      {
        title: "Size in the room",
        text: "Check the dimensions against your wall. Large works change a whole space.",
      },
      {
        title: "Framing",
        text: "Many works arrive stretched and ready to hang; the listing says if a frame is included.",
      },
    ],
    story:
      "From the Mughal miniature workshops to the studios of Lahore's National College of Arts, painting has long been how this land tells its stories. Today's painters carry that inheritance into vivid landscapes, crowded city streets and fearless abstraction.",
    highlights: [
      "Oil & acrylic",
      "Northern landscapes",
      "City scenes & abstracts",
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
      {
        title: "Paper matters",
        text: "Heavier, acid-free paper keeps a drawing crisp for decades. The materials list says which was used.",
      },
      {
        title: "Under glass",
        text: "Graphite and charcoal smudge easily, so frame drawings behind glass.",
      },
      {
        title: "Soft light",
        text: "Keep drawings out of direct sun to protect the paper's tone.",
      },
    ],
    story:
      "A drawing is the most direct trace of an artist's hand: no colour to hide behind, only line, pressure and patience. These are quiet studies of old cities, everyday rituals and faces, made in graphite, charcoal and ink.",
    highlights: [
      "Graphite & charcoal",
      "Architecture & still life",
      "Studies & portraits",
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
      {
        title: "Original or print",
        text: "Original inked pages are one of a kind; giclée prints are signed and limited. Each listing says which.",
      },
      {
        title: "Screentone & ink",
        text: "On originals, look for hand-applied tone and correction marks: signs of real process.",
      },
      {
        title: "Commissions",
        text: "Many artists here draw custom characters. Look for the “Custom orders open” label.",
      },
    ],
    story:
      "A generation raised on anime is now drawing its own. Pakistani manga artists borrow the panels, speed lines and screentone of Japanese comics and fill them with stories set in the Margalla Hills, Karachi's streets and folk tales from home.",
    highlights: [
      "Original inked pages",
      "Signed giclée prints",
      "Custom characters",
    ],
  },
  {
    slug: "truck-art",
    name: "Truck Art",
    blurb: "Hand-painted panels in the GT Road tradition",
    studio: "truck-art",
    coverArtworkId: "a7",
    headline: "The open road, painted by hand",
    intro:
      "Peacocks, flowers, poetry and bright borders, painted freehand by the artists who decorate Pakistan's trucks and buses, now on panels, kettles and pieces made for the home.",
    notes: [
      {
        title: "Freehand",
        text: "Real truck art is painted by hand; tiny variations in the florals are the maker's signature.",
      },
      {
        title: "Made to last",
        text: "Enamel on metal was made for the road. Indoors it keeps its shine for years.",
      },
      {
        title: "Personal touches",
        text: "Many painters add names, verses or dates on request. Ask through a custom order.",
      },
    ],
    story:
      "Born in the workshops of Rawalpindi and Karachi, truck art turned working vehicles into moving galleries: peacocks, roses, mirrors and verses that travel the length of the country. It's joyful, devotional and unmistakably Pakistani.",
    highlights: [
      "Hand-painted panels",
      "Decorated kettles & objects",
      "Names & verses on request",
    ],
  },
  {
    slug: "sculpture",
    name: "Sculpture & Figures",
    blurb: "Clay, stone, resin and cast figures",
    studio: "sculpture",
    coverArtworkId: "a6",
    headline: "Form, weight and light",
    intro:
      "Clay, terracotta, stone, resin and cast figures, made to be walked around and seen from every side.",
    notes: [
      {
        title: "Every side",
        text: "Check the listing's turnaround photos: sculpture should hold up from all angles.",
      },
      {
        title: "Weight & base",
        text: "Heavier pieces need a stable surface; the listing gives the weight.",
      },
      {
        title: "Light",
        text: "A single light from above or the side brings out the form best.",
      },
    ],
    story:
      "Long before canvas, this region shaped clay: the figurines of Mohenjo-daro and the Buddhist sculpture of Gandhara are among the oldest art in South Asia. Today's sculptors continue that conversation with form, weight and light in terracotta, stone and resin.",
    highlights: [
      "Terracotta & clay",
      "Stone & cast figures",
      "Made to be seen in the round",
    ],
  },
  {
    slug: "crafts",
    name: "Handmade Crafts",
    blurb: "Woodwork, pottery, embroidery, resin and more",
    studio: "crafts",
    coverArtworkId: "a14",
    headline: "Made slowly, by hand, to be lived with",
    intro:
      "Carved walnut from Chiniot, Multani blue pottery, Balochi embroidery, resin and more: useful, beautiful things made by craftspeople across Pakistan.",
    notes: [
      {
        title: "The material",
        text: "Each listing names the wood, clay, thread or resin used. Natural materials age beautifully.",
      },
      {
        title: "Handmade marks",
        text: "Small irregularities in a glaze, a stitch or a cut are proof of the hand, not flaws.",
      },
      {
        title: "Care",
        text: "Care notes come with every piece: a little wax for wood, a soft cloth for pottery.",
      },
    ],
    story:
      "Every region of Pakistan has a craft it's known for: carved walnut from Chiniot, cobalt-blue pottery from Multan, mirror-work embroidery from Balochistan and Sindh. These are skills passed down through families, made to be used and loved every day.",
    highlights: [
      "Woodwork & carving",
      "Pottery & embroidery",
      "Resin & paper craft",
    ],
  },
];

export const sampleArtistStories: ArtistStory[] = [
  {
    slug: "karim-bakhsh",
    name: "Ustad Karim Bakhsh",
    city: "Chiniot",
    discipline: "Master woodcarver",
    quote:
      "My grandfather taught me that the walnut already knows its pattern. I only help it remember.",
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
    quote:
      "I paint the north the way it feels at five in the morning: quiet and impossibly bright.",
    story:
      "NCA graduate who spends every summer in Gilgit-Baltistan, filling sketchbooks that become large canvases back in Lahore.",
    featuredArtworkId: "a1",
    yearsPractising: 9,
  },
  {
    slug: "hamza-siddiqui",
    name: "Hamza Siddiqui",
    city: "Islamabad",
    discipline: "Manga artist",
    quote:
      "Every panel is a pause in a story. I want people to stop scrolling and stay there.",
    story:
      "Self-taught illustrator who draws original manga mixing Japanese style with stories from the Margalla Hills.",
    featuredArtworkId: "a3",
    yearsPractising: 6,
  },
];
