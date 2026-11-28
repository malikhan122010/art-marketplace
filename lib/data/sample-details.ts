import type { ArtistProfile, ArtworkDetail, Review } from "@/lib/types";

/*
  SAMPLE DATA — extra artwork details, artist profiles and reviews
  (fictional; replaced by the database in Stage 7).
*/

export const sampleArtworkDetails: Record<string, ArtworkDetail> = {
  a1: {
    kind: "original",
    year: 2026,
    description:
      "Painted after a dawn walk above Karimabad, when the first light catches Rakaposhi before the valley wakes. Layers of thin acrylic glaze give the sky its glow.",
    process:
      "Sketched on location, then painted in the studio over three weeks in thin translucent layers, finished with a satin varnish.",
    materials: [
      "Acrylic",
      "Cotton canvas",
      "Pine stretcher bars",
      "Satin varnish",
    ],
    quantity: 1,
    shippingFeePKR: 1500,
    dispatchDays: "3–5 working days",
    framing: "Stretched and ready to hang; frame not included",
  },
  a2: {
    kind: "original",
    year: 2026,
    description:
      "A quiet evening study of the old city's skyline, drawn from the rooftops near Wazir Khan.",
    process:
      "Graphite on location in a single sitting, refined with hatching in the studio.",
    materials: ["Graphite (2H–6B)", "300gsm acid-free paper"],
    quantity: 1,
    shippingFeePKR: 600,
    dispatchDays: "2–3 working days",
    framing: "Unframed, shipped flat between boards",
  },
  a3: {
    kind: "original",
    year: 2026,
    description:
      "The closing panel of a short original manga about a wandering swordsman in the Margalla Hills.",
    process:
      "Pencilled, inked with a G-pen and brush, screentone applied by hand.",
    materials: ["India ink", "Hand-cut screentone", "Bristol board"],
    quantity: 1,
    shippingFeePKR: 500,
    dispatchDays: "2–3 working days",
    framing: "Unframed, shipped flat",
  },
  a4: {
    kind: "handmade",
    year: 2025,
    description:
      "A jharokha-inspired panel carved from a single walnut board in the Chiniot tradition, with eight-pointed stars set in a lattice.",
    process:
      "Hand-carved with chisels and gouges over six weeks, then hand-rubbed with natural wax.",
    materials: ["Kashmiri walnut", "Natural beeswax finish"],
    quantity: 1,
    shippingFeePKR: 3500,
    dispatchDays: "5–7 working days",
    framing: "Wall-mount fittings included",
  },
  a5: {
    kind: "original",
    year: 2026,
    description:
      "The Indus as ribbons of colour, from the saffron of Sindh's fields to the deep indigo of its night water.",
    process:
      "Oil applied with palette knives and wide brushes, built up over two months.",
    materials: ["Oil paint", "Linen canvas", "Cold wax medium"],
    quantity: 1,
    shippingFeePKR: 2500,
    dispatchDays: "5–7 working days",
    framing: "Stretched; frame not included",
  },
  a6: {
    kind: "original",
    year: 2025,
    description:
      "A seated figure in quiet contemplation, the second in a series about rest.",
    process: "Hand-built in coils, burnished, and fired in a wood-fired kiln.",
    materials: ["Terracotta clay", "Wood-fired"],
    quantity: 1,
    shippingFeePKR: 2000,
    dispatchDays: "4–6 working days",
    framing: "Shipped in a custom padded crate",
  },
  a7: {
    kind: "handmade",
    year: 2026,
    description:
      "A peacock in full display, painted freehand in the truck-art tradition of Rawalpindi workshops.",
    process:
      "Enamel paints brushed freehand on a primed metal panel; border painted with a single-hair brush.",
    materials: ["Enamel paint", "Galvanised steel panel"],
    quantity: 3,
    shippingFeePKR: 1200,
    dispatchDays: "3–5 working days",
    framing: "Hanging hooks included",
  },
  a8: {
    kind: "original",
    year: 2026,
    description:
      "Saddar in the first monsoon rain: neon signs smearing across wet tarmac and a rickshaw waiting it out.",
    process:
      "Oil, painted wet-into-wet to capture reflections, finished in one long session.",
    materials: ["Oil paint", "Cotton canvas"],
    quantity: 1,
    shippingFeePKR: 2000,
    dispatchDays: "4–6 working days",
    framing: "Stretched; frame not included",
  },
  a9: {
    kind: "original",
    year: 2026,
    description:
      "A charcoal study of the afternoon chai ritual, steam and all.",
    process:
      "Willow and compressed charcoal, lifted with a kneaded eraser and fixed.",
    materials: ["Willow charcoal", "Compressed charcoal", "Cotton paper"],
    quantity: 1,
    shippingFeePKR: 600,
    dispatchDays: "2–3 working days",
    framing: "Unframed, shipped flat",
  },
  a10: {
    kind: "print",
    year: 2026,
    description:
      "A kitsune mask glowing under festival lights. Signed and numbered giclée print from the original digital painting.",
    process:
      "Painted digitally, printed on archival cotton rag with pigment inks in an edition of 50.",
    materials: ["Pigment inks", "308gsm cotton rag paper"],
    quantity: 42,
    shippingFeePKR: 450,
    dispatchDays: "2–3 working days",
    framing: "Unframed; ships in a rigid mailer",
  },
  a11: {
    kind: "handmade",
    year: 2026,
    description:
      "A round serving tray where turquoise resin waves break on a sandy shore.",
    process:
      "Layered epoxy resin poured into a turned sheesham frame, cured for a week and sealed food-safe.",
    materials: ["Sheesham wood", "Food-safe epoxy resin"],
    quantity: 2,
    shippingFeePKR: 700,
    dispatchDays: "3–5 working days",
  },
  a12: {
    kind: "handmade",
    year: 2026,
    description:
      "A cardboard standee of an original courier character, perfect for a studio or a child's room.",
    process:
      "Cut from triple-wall cardboard, hand-painted with acrylics and sealed.",
    materials: ["Triple-wall cardboard", "Acrylic paint", "Matte sealant"],
    quantity: 5,
    shippingFeePKR: 900,
    dispatchDays: "4–6 working days",
  },
  a13: {
    kind: "handmade",
    year: 2026,
    description:
      "A working chai kettle painted with the roses, borders and lucky motifs of the GT Road's decorated trucks.",
    process:
      "Hand-painted freehand in enamel on a polished aluminium kettle, then sealed. Painted surfaces are for display; the inside is untouched and food-safe.",
    materials: ["Aluminium kettle", "Enamel paint", "Clear sealant"],
    quantity: 4,
    shippingFeePKR: 600,
    dispatchDays: "3–5 working days",
  },
  a14: {
    kind: "handmade",
    year: 2026,
    description:
      "A slender vase in Multan's famous blue pottery tradition: cobalt and turquoise flowers on a soft white glaze.",
    process:
      "Thrown by hand, painted freehand with mineral glazes and fired in a traditional kiln.",
    materials: ["Earthenware clay", "Cobalt & turquoise glazes"],
    quantity: 3,
    shippingFeePKR: 800,
    dispatchDays: "3–5 working days",
  },
  a15: {
    kind: "handmade",
    year: 2026,
    description:
      "A cushion panel in Balochi needlework, with tiny mirrors stitched in among bright geometric motifs.",
    process:
      "Embroidered entirely by hand over about three weeks; the mirrors are stitched in place, not glued.",
    materials: ["Cotton base", "Silk & cotton thread", "Small glass mirrors"],
    quantity: 2,
    shippingFeePKR: 400,
    dispatchDays: "2–4 working days",
  },
};

export const sampleArtists: ArtistProfile[] = [
  {
    slug: "ayesha-rahman",
    name: "Ayesha Rahman",
    city: "Lahore",
    discipline: "Landscape painter",
    bio: "NCA graduate who spends every summer in Gilgit-Baltistan filling sketchbooks that become large canvases back in Lahore.",
    yearsPractising: 9,
    customOrders: true,
    commissionTime: "4–6 weeks",
    joined: "2026",
  },
  {
    slug: "bilal-qureshi",
    name: "Bilal Qureshi",
    city: "Karachi",
    discipline: "Draughtsman",
    bio: "Architect by training who draws cities the way he first learned to see them: in quiet, precise lines.",
    yearsPractising: 12,
    customOrders: true,
    commissionTime: "2–3 weeks",
    joined: "2026",
  },
  {
    slug: "hamza-siddiqui",
    name: "Hamza Siddiqui",
    city: "Islamabad",
    discipline: "Manga artist",
    bio: "Self-taught illustrator drawing original manga that mixes Japanese style with stories from the Margalla Hills.",
    yearsPractising: 6,
    customOrders: true,
    commissionTime: "2–4 weeks",
    joined: "2026",
  },
  {
    slug: "karim-bakhsh",
    name: "Ustad Karim Bakhsh",
    city: "Chiniot",
    discipline: "Master woodcarver",
    bio: "Third-generation carver whose workshop has shaped jharokhas, doors and chests for over sixty years.",
    yearsPractising: 34,
    customOrders: true,
    commissionTime: "6–10 weeks",
    joined: "2026",
  },
  {
    slug: "sana-baloch",
    name: "Sana Baloch",
    city: "Quetta",
    discipline: "Painter & embroiderer",
    bio: "Paints rivers, deserts and the colours of Balochistan as bold abstractions, and keeps her family's tradition of Balochi needlework alive.",
    yearsPractising: 8,
    customOrders: false,
    joined: "2026",
  },
  {
    slug: "maryam-shah",
    name: "Maryam Shah",
    city: "Peshawar",
    discipline: "Sculptor",
    bio: "Works in clay and terracotta, exploring rest, stillness and the human form.",
    yearsPractising: 11,
    customOrders: true,
    commissionTime: "6–8 weeks",
    joined: "2026",
  },
  {
    slug: "rafiq-ahmed",
    name: "Rafiq Ahmed",
    city: "Rawalpindi",
    discipline: "Truck artist",
    bio: "Has painted trucks and buses on the GT Road for twenty years; now brings truck art to walls and homes.",
    yearsPractising: 20,
    customOrders: true,
    commissionTime: "2–3 weeks",
    joined: "2026",
  },
  {
    slug: "zara-hussain",
    name: "Zara Hussain",
    city: "Karachi",
    discipline: "Painter",
    bio: "Paints Karachi's streets, rain and light in loose, atmospheric oils.",
    yearsPractising: 7,
    customOrders: true,
    commissionTime: "3–5 weeks",
    joined: "2026",
  },
  {
    slug: "noor-fatima",
    name: "Noor Fatima",
    city: "Multan",
    discipline: "Resin artist & potter",
    bio: "Works in resin and in Multan's blue pottery tradition, making functional pieces for everyday life.",
    yearsPractising: 4,
    customOrders: true,
    commissionTime: "2–3 weeks",
    joined: "2026",
  },
  {
    slug: "daniyal-mirza",
    name: "Daniyal Mirza",
    city: "Faisalabad",
    discipline: "Illustrator & maker",
    bio: "Turns original characters into hand-painted cardboard standees and props.",
    yearsPractising: 5,
    customOrders: true,
    commissionTime: "1–2 weeks",
    joined: "2026",
  },
];

export const sampleReviews: Omit<Review, "id" | "photo" | "reply">[] = [
  {
    artworkId: "a1",
    name: "Mehwish K.",
    city: "Islamabad",
    rating: 5,
    text: "Even more luminous in person. Packed beautifully and arrived in three days.",
    date: "2026-10-28",
  },
  {
    artworkId: "a1",
    name: "Omar R.",
    city: "Lahore",
    rating: 5,
    text: "Ayesha shared progress photos of the varnish layers. Felt like owning a piece of the north.",
    date: "2026-11-09",
  },
  {
    artworkId: "a4",
    name: "Farah S.",
    city: "Karachi",
    rating: 5,
    text: "The carving depth is incredible. It's the centrepiece of our hallway now.",
    date: "2026-10-02",
  },
  {
    artworkId: "a7",
    name: "Hassan A.",
    city: "Multan",
    rating: 4,
    text: "Bright, joyful and well made. Slightly smaller than I pictured, so do check the size.",
    date: "2026-11-25",
  },
  {
    artworkId: "a3",
    name: "Zain M.",
    city: "Rawalpindi",
    rating: 5,
    text: "You can see the correction marks and real screentone. A proper original.",
    date: "2026-11-01",
  },
];
