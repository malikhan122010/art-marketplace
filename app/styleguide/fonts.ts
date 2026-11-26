import { Cormorant_Garamond, Geist, Instrument_Serif, Noto_Nastaliq_Urdu } from "next/font/google";

/*
  Alternative fonts shown ONLY on the styleguide so you can compare them.
  Whichever you choose moves to app/layout.tsx; the rest get deleted.
*/

export const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
export const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });
export const geist = Geist({ subsets: ["latin"], display: "swap" });
export const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], weight: "400", display: "swap" });
