import type { Metadata } from "next";
import { LegalPage, Points } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Shipping & delivery",
  description: "How artists pack and ship your artwork, what shipping costs, and how to follow your parcel.",
};

/* SHIPPING & DELIVERY (Stage 13a): explains the rules built in Stage 10 (D42, D46, D47). */
export default function ShippingPage() {
  return (
    <LegalPage
      legal={false}
      eyebrow="Help"
      title="Shipping & delivery"
      summary={<p>Every artist packs and ships their own work, straight from their studio to your door, anywhere in Pakistan.</p>}
      related={[
        { href: "/help/cash-on-delivery", label: "Cash on Delivery" },
        { href: "/help/returns", label: "Returns & refunds" },
        { href: "/account/orders", label: "Your orders" },
      ]}
      sections={[
        {
          id: "one-parcel",
          heading: "One parcel per artist",
          body: (
            <>
              <p>
                If your bag has pieces from several artists, each artist sends their own parcel. That&rsquo;s why your
                checkout shows one order per artist, each with its own number (for example UG2611-01042).
              </p>
            </>
          ),
        },
        {
          id: "cost",
          heading: "What shipping costs",
          body: (
            <Points
              items={[
                "Each piece shows its shipping fee on its page.",
                "If you buy several pieces from the same artist, you pay shipping only once: the highest fee among those pieces.",
                "Shipping is shown separately in your bag and at checkout, before you pay.",
              ]}
            />
          ),
        },
        {
          id: "timing",
          heading: "When it ships",
          body: (
            <Points
              items={[
                "After you order, the artist confirms within 3 days. If they don't, the order is cancelled automatically and any online payment is refunded.",
                "Each piece shows how long the artist needs to dispatch it (for example \"3–5 days\"). Custom pieces follow the time agreed in the quote.",
                "When the parcel leaves, you see the courier and the tracking number in Your orders.",
              ]}
            />
          ),
        },
        {
          id: "arrival",
          heading: "When it arrives",
          body: (
            <>
              <p>
                Please open the parcel carefully and check the piece. If it&rsquo;s fine, press &ldquo;I received
                it&rdquo; on the order. If nobody marks it, an order is treated as delivered 14 days after dispatch.
              </p>
              <p>
                If it arrived damaged or isn&rsquo;t as described, report it within 3 days with photos (see Returns &amp;
                refunds). Keep the packaging.
              </p>
            </>
          ),
        },
        {
          id: "cancel",
          heading: "Changing your mind before it ships",
          body: <p>You can cancel an order free of charge until the artist marks it dispatched. Online payments are refunded in full.</p>,
        },
      ]}
    />
  );
}
