/*
  Site-wide settings, in ONE place.
  The brand name and contact details are PLACEHOLDERS (decisions D1, D55,
  D57). When you choose the real name / email / WhatsApp, change them here
  and the footer, help, legal and contact pages all update.
*/
export const site = {
  name: "Untitled Gallery",
  tagline: "Original art & handmade work from Pakistan",
  description:
    "A gallery-marketplace where verified Pakistani artists sell original paintings, sketches, manga art, truck art, sculpture and handmade crafts.",
  currency: "PKR",
  /** The public web address. Set NEXT_PUBLIC_SITE_URL at launch (e.g. https://untitledgallery.pk). */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  /** Search engines may index the site only when NEXT_PUBLIC_ALLOW_INDEXING=1 (set at launch, Stage 13d). */
  allowIndexing: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "1",
  locale: "en_PK",
  /** Shows the "Preview site" strip (NEXT_PUBLIC_PREVIEW=1 on the private Vercel preview). */
  preview: process.env.NEXT_PUBLIC_PREVIEW === "1",
  /* Fixed rather than "current year" so pages can be fully pre-rendered. */
  copyrightYear: 2026,

  contact: {
    /** PLACEHOLDER: a reserved example address that can't receive mail */
    email: "support@untitledgallery.example",
    /** PLACEHOLDER: add a WhatsApp number like "+92 300 1234567" when ready */
    whatsapp: null as string | null,
    hours: "Monday to Saturday, 10 am – 6 pm (Pakistan time)",
    replyWithin: "one working day",
    /** shown on legal pages; real business details come with registration */
    businessDetails: "Business registration details will be added here.",
  },

  legal: {
    /** while true, every legal page shows a "draft, under review" notice (D54) */
    draft: true,
    updated: "28 November 2026",
  },
} as const;
