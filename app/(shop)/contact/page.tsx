import type { Metadata } from "next";
import { Mail, MessageCircle } from "lucide-react";
import { LegalPage } from "@/components/legal/LegalPage";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact us",
  description: "How to reach the gallery team, and quick answers to common questions.",
};

/* CONTACT & QUICK ANSWERS (Stage 13a). Contact details come from lib/site.ts (placeholders, D55). */
export default function ContactPage() {
  const c = site.contact;
  return (
    <LegalPage
      legal={false}
      eyebrow="Help"
      title="Contact us"
      summary={
        <div className="grid gap-3">
          <p>
            We&rsquo;re a small team. We reply within {c.replyWithin}, {c.hours}.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2 text-base">
            <a href={`mailto:${c.email}`} className="inline-flex items-center gap-2 font-semibold underline underline-offset-4">
              <Mail size={17} aria-hidden /> {c.email}
            </a>
            {c.whatsapp && (
              <a
                href={`https://wa.me/${c.whatsapp.replace(/[^\d]/g, "")}`}
                className="inline-flex items-center gap-2 font-semibold underline underline-offset-4"
              >
                <MessageCircle size={17} aria-hidden /> WhatsApp {c.whatsapp}
              </a>
            )}
          </p>
        </div>
      }
      sections={[
        {
          id: "order",
          heading: "About an order",
          body: (
            <p>
              Most things can be done straight from{" "}
              <TransitionLink href="/account/orders" className="font-semibold underline underline-offset-4">
                Your orders
              </TransitionLink>
              : follow the parcel, cancel before dispatch, confirm it arrived, or report a problem within 3 days. If you
              write to us, include your order number (it starts with UG).
            </p>
          ),
        },
        {
          id: "faq",
          heading: "Quick answers",
          body: (
            <dl className="grid gap-4">
              {[
                ["Are the artworks original?", "Every artist and every listing is checked by our team before it goes live. Prints are always labelled as prints."],
                ["Can I pay in cash?", "Yes, on eligible pieces, up to the Cash on Delivery limit per parcel. See Cash on Delivery."],
                ["How long does delivery take?", "Each piece shows how long the artist needs to dispatch it; couriers usually take a few days more."],
                ["Can I return a piece?", "Yes, if it arrives damaged or isn't as described: report it within 3 days. Change-of-mind returns aren't possible for original art."],
                ["Can I ask for something custom?", "Yes. Send a free brief to an artist who's taking custom orders."],
              ].map(([q, a]) => (
                <div key={q}>
                  <dt className="font-semibold">{q}</dt>
                  <dd className="mt-1 text-ink/70">{a}</dd>
                </div>
              ))}
            </dl>
          ),
        },
        {
          id: "artists",
          heading: "For artists",
          body: (
            <p>
              Questions about selling, commission or payments? See{" "}
              <TransitionLink href="/sell" className="font-semibold underline underline-offset-4">
                Sell your artwork
              </TransitionLink>{" "}
              and the{" "}
              <TransitionLink href="/seller-agreement" className="font-semibold underline underline-offset-4">
                seller agreement
              </TransitionLink>
              , or write to us.
            </p>
          ),
        },
      ]}
      related={[
        { href: "/help/shipping", label: "Shipping & delivery" },
        { href: "/help/cash-on-delivery", label: "Cash on Delivery" },
        { href: "/help/returns", label: "Returns & refunds" },
        { href: "/help/custom-orders", label: "Custom orders" },
      ]}
    />
  );
}
