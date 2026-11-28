import type { Metadata } from "next";
import { LegalPage, Points } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Custom orders",
  description: "How custom artwork requests, quotes, deposits and cancellations work.",
};

/* CUSTOM ORDERS (Stage 13a): explains D9 and the Stage 11c flow. */
export default function CustomHelpPage() {
  return (
    <LegalPage
      eyebrow="Help · policy"
      title="Custom orders"
      summary={<p>Ask an artist to make something just for you. Here&rsquo;s exactly how quotes, deposits and cancelling work.</p>}
      related={[
        { href: "/custom", label: "Start a custom request" },
        { href: "/help/returns", label: "Returns & refunds" },
      ]}
      sections={[
        {
          id: "steps",
          heading: "How it works",
          body: (
            <Points
              items={[
                "You send a brief to an artist who's taking custom orders: your idea, size, budget, date and up to 3 reference photos. Sending a brief is free.",
                "The artist replies with a quote: price, shipping, how many days they need, and a deposit between 30% and 50% of the price.",
                "You accept by paying the deposit online. Nothing is charged before that.",
                "The artist starts, shares progress in your conversation, and shows you the finished piece with a photo.",
                "You pay the rest online or by Cash on Delivery, and it's shipped like any other order.",
              ]}
            />
          ),
        },
        {
          id: "cancel",
          heading: "Cancelling",
          body: (
            <Points
              items={[
                "Before you pay the deposit, you can cancel at any time.",
                "After paying the deposit but before the artist starts work, you can cancel and get the full deposit back.",
                "Once the artist has started, the deposit is kept to pay for their time and materials if you cancel.",
                "If the artist can't finish your piece, the request is cancelled and you get the full deposit back.",
              ]}
            />
          ),
        },
        {
          id: "privacy",
          heading: "Your photos and messages",
          body: (
            <p>
              Reference photos, progress photos and messages are private: only you, the artist and our team can see them.
            </p>
          ),
        },
        {
          id: "copyright",
          heading: "Who owns the design",
          body: (
            <p>
              You own the physical piece. Unless you agree otherwise with the artist in writing, the artist keeps the
              copyright and may show photos of the work in their portfolio. Please don&rsquo;t ask artists to copy
              someone else&rsquo;s copyrighted artwork or logos.
            </p>
          ),
        },
      ]}
    />
  );
}
