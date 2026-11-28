/*
  REVIEW REASONS (BLUEPRINT D36) — what an admin can tick when sending an
  artist application back. The artist sees the plain label and a tip on how
  to fix it, then re-applies. Keys are stored in the database
  (artist_applications.review_reasons), so only add new keys, never rename.
*/

export const REVIEW_REASONS = [
  {
    key: "printed_work",
    label: "Your work looks printed or copied, not original",
    fix: "Show your own original pieces: add close-up photos of the surface (brushstrokes, pencil marks, carving) and a photo of you at work.",
  },
  {
    key: "portfolio_unclear",
    label: "Portfolio photos are unclear or too few",
    fix: "Add 3–8 sharp photos in daylight, each showing a whole piece, with nothing cut off.",
  },
  {
    key: "cnic_unclear",
    label: "CNIC photo is unclear or unreadable",
    fix: "Retake the front and back of your CNIC on a flat surface, in good light, with all text readable and no glare.",
  },
  {
    key: "cnic_mismatch",
    label: "CNIC doesn't match the selfie or the name",
    fix: "Use your own CNIC, and make sure the name and face match the person applying.",
  },
  {
    key: "selfie_unclear",
    label: "Selfie check is missing or unclear",
    fix: "Take a clear selfie holding your CNIC next to your face, or record a short video saying your name and showing your CNIC.",
  },
  {
    key: "phone_unreachable",
    label: "We couldn't reach your phone number",
    fix: "Check your mobile number is correct and switched on; we may call to confirm it.",
  },
  {
    key: "details_incomplete",
    label: "Shop details or bio are incomplete",
    fix: "Complete your shop name, city, a short bio about your work, and your studio or pickup address.",
  },
  {
    key: "other",
    label: "Something else (see the note)",
    fix: "Please read our note and update your application.",
  },
] as const;

export type ReviewReasonKey = (typeof REVIEW_REASONS)[number]["key"];
export const REVIEW_REASON_KEYS = REVIEW_REASONS.map((r) => r.key) as [
  ReviewReasonKey,
  ...ReviewReasonKey[],
];

export function reasonsFor(keys: string[] | null | undefined) {
  return REVIEW_REASONS.filter((r) => keys?.includes(r.key));
}
