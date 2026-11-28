/*
  LISTING REVIEW REASONS (BLUEPRINT D38) — what an admin can tick when sending
  an artwork listing back. The artist sees the label and a tip, fixes it and
  resubmits. Keys are stored in the database (artworks.review_reasons): only
  add new keys, never rename.
*/

export const LISTING_REASONS = [
  {
    key: "photos_unclear",
    label: "Photos are unclear, too dark or cut off",
    fix: "Retake in daylight against a plain wall, with the whole piece in view and nothing cut off. Add a close-up of the surface.",
  },
  {
    key: "print_as_original",
    label: "Looks like a print but is listed as an original",
    fix: "If it's a print, choose “Signed print”. If it's original, add close-ups of brushwork, pencil marks or carving.",
  },
  {
    key: "wrong_category",
    label: "Wrong world or craft type",
    fix: "Choose the world (and craft type, for Handmade Crafts) that fits the piece best.",
  },
  {
    key: "details_missing",
    label: "Size, materials or description are missing or unclear",
    fix: "Add the exact size, the materials used and a few sentences about the piece.",
  },
  {
    key: "price_issue",
    label: "Price or shipping fee looks wrong",
    fix: "Check the price and shipping fee (whole rupees). Shipping is charged on top of the price.",
  },
  {
    key: "not_allowed",
    label: "This item isn't allowed in the gallery",
    fix: "We only list original art, signed prints of your own work and handmade pieces you made yourself.",
  },
  {
    key: "other",
    label: "Something else (see the note)",
    fix: "Please read our note and update your listing.",
  },
] as const;

export type ListingReasonKey = (typeof LISTING_REASONS)[number]["key"];
export const LISTING_REASON_KEYS = LISTING_REASONS.map((r) => r.key) as [
  ListingReasonKey,
  ...ListingReasonKey[],
];

export function listingReasonsFor(keys: string[] | null | undefined) {
  return LISTING_REASONS.filter((r) => keys?.includes(r.key));
}
