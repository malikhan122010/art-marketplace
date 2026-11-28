import { Noto_Nastaliq_Urdu } from "next/font/google";

/*
  Urdu font, shown on the styleguide as a preview for when Urdu is added (D3).
  The site's main fonts (Fraunces + Manrope) are loaded in app/layout.tsx.
*/
export const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: "400",
  display: "swap",
});
