import type { Metadata } from "next";
import { LegalPage, Points } from "@/components/legal/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Our story",
  description: `Why ${site.name} exists, and our promise that every piece is real, original and honestly described.`,
};

/* ABOUT + AUTHENTICITY PROMISE (Stage 13a). */
export default function AboutPage() {
  return (
    <LegalPage
      legal={false}
      eyebrow="About"
      title="A gallery for Pakistan's makers"
      summary={
        <p>
          {site.name} is where verified Pakistani artists and craftspeople sell their own work directly: paintings,
          sketches, manga art, truck art, sculpture and handmade crafts.
        </p>
      }
      sections={[
        {
          id: "why",
          heading: "Why we exist",
          body: (
            <>
              <p>
                Pakistan is full of extraordinary makers, from Lahore studios to Chiniot woodcarvers and truck painters on
                the Grand Trunk Road. Many sell only through word of mouth or crowded marketplaces where their work is
                cropped, discounted and lost among mass-produced goods.
              </p>
              <p>
                We built a calm gallery instead: every piece shown large and uncropped, with the story of who made it and
                how. Artists set their own prices, ship their own work, and keep most of every sale.
              </p>
            </>
          ),
        },
        {
          id: "authenticity",
          heading: "Our authenticity promise",
          body: (
            <Points
              items={[
                "Every artist is verified before they can sell: an identity check with their CNIC, and a look at their real work.",
                "Every listing is reviewed by our team before it goes live, and again after major changes.",
                "Originals are one of a kind. Prints are always labelled as prints.",
                "If a piece isn't as described, for example a print sold as an original, you get a full refund.",
              ]}
            />
          ),
        },
        {
          id: "how",
          heading: "How we earn",
          body: (
            <p>
              We take a small commission on each completed sale. There are no listing fees for artists. You pay the price
              the artist sets, plus shipping.
            </p>
          ),
        },
      ]}
      related={[
        { href: "/artists", label: "Meet the artists" },
        { href: "/sell", label: "Sell your artwork" },
      ]}
    />
  );
}
