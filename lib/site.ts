/*
  Site-wide settings.
  The brand name is a PLACEHOLDER (decision D1). When you choose the real name,
  change it here and it updates across the whole site.
*/
export const site = {
  name: "Untitled Gallery",
  tagline: "Original art & handmade work from Pakistan",
  description:
    "A gallery-marketplace where verified Pakistani artists sell original paintings, sketches, woodwork, sculpture, manga art and handmade creations.",
  currency: "PKR",
  /* Fixed rather than "current year" so pages can be fully pre-rendered. */
  copyrightYear: 2026,
} as const;
