import type { Metadata } from "next";
import { LegalPage, Points } from "@/components/legal/LegalPage";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: `The rules for buying and using ${site.name}, in plain language.`,
};

const link = "font-semibold underline underline-offset-4";

/* TERMS OF USE (Stage 13a, draft per D54). Mirrors the rules actually built in Stages 7–12. */
export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of use"
      summary={
        <p>
          These terms explain how buying on {site.name} works and what we expect from everyone using it. By creating an
          account or placing an order, you agree to them.
        </p>
      }
      related={[
        { href: "/privacy", label: "Privacy" },
        { href: "/help/returns", label: "Returns & refunds" },
        { href: "/seller-agreement", label: "Seller agreement" },
      ]}
      sections={[
        {
          id: "who",
          heading: "Who sells to you",
          body: (
            <>
              <p>
                {site.name} is a marketplace. Each artwork is sold by the independent artist or maker who listed it; they
                are the seller, set the price, and pack and ship the piece. We verify artists, review listings, run the
                website and handle payments and disputes.
              </p>
              <p>{site.contact.businessDetails}</p>
            </>
          ),
        },
        {
          id: "account",
          heading: "Your account",
          body: (
            <Points
              items={[
                "You need an account to buy, review or send a custom request. Keep your login private; you're responsible for what happens in your account.",
                "Give a real name, delivery address and Pakistani mobile number so artists can deliver.",
                "We may pause or close accounts that break these terms, for example fake orders, abuse of Cash on Delivery or harassment.",
              ]}
            />
          ),
        },
        {
          id: "prices",
          heading: "Prices and payment",
          body: (
            <Points
              items={[
                "Prices are in Pakistani rupees (PKR) and set by the artist. Shipping is shown separately before you pay.",
                "The price and stock are checked again when you place the order; the price you see at checkout is the price you pay.",
                <>You can pay online or, on eligible pieces, by Cash on Delivery. See <TransitionLink href="/help/cash-on-delivery" className={link}>Cash on Delivery</TransitionLink>.</>,
                "Online orders are held for 30 minutes while you pay; unpaid orders are cancelled automatically.",
                "Some pieces are marked \"Promoted\": the artist paid for them to be shown first in their category and on Explore. It doesn't change the price, the checks we make or your protections.",
              ]}
            />
          ),
        },
        {
          id: "orders",
          heading: "Orders, cancelling and delivery",
          body: (
            <Points
              items={[
                "Your order becomes binding when the artist confirms it. If they don't confirm within 3 days, it's cancelled and any payment refunded.",
                "You can cancel free of charge until the piece is dispatched.",
                <>Delivery details are in <TransitionLink href="/help/shipping" className={link}>Shipping &amp; delivery</TransitionLink>.</>,
              ]}
            />
          ),
        },
        {
          id: "returns",
          heading: "Returns and refunds",
          body: (
            <p>
              Pieces that arrive damaged or aren&rsquo;t as described can be returned for a full refund if reported within 3
              days of delivery. There are no change-of-mind returns. Full details:{" "}
              <TransitionLink href="/help/returns" className={link}>
                Returns &amp; refunds
              </TransitionLink>
              . Custom orders also follow the{" "}
              <TransitionLink href="/help/custom-orders" className={link}>
                custom order rules
              </TransitionLink>
              .
            </p>
          ),
        },
        {
          id: "reviews",
          heading: "Reviews and messages",
          body: (
            <Points
              items={[
                "Only buyers whose piece was delivered can review it. Reviews must be honest and about the piece and the service.",
                "No insults, personal phone numbers or addresses, or advertising. We may hide reviews that break these rules.",
                "Keep conversations with artists about the work, and inside the website.",
              ]}
            />
          ),
        },
        {
          id: "copyright",
          heading: "Copyright",
          body: (
            <p>
              Buying an artwork gives you the physical piece, not the copyright. Artists keep the right to their images and
              designs. Photos on this website belong to the artists or to us; please don&rsquo;t reuse them without
              permission.
            </p>
          ),
        },
        {
          id: "liability",
          heading: "Our responsibility",
          body: (
            <p>
              We work hard to make sure artists and listings are genuine, and we step in when something goes wrong. We
              aren&rsquo;t responsible for delays caused by couriers or events outside anyone&rsquo;s control. Nothing in
              these terms takes away rights you have under Pakistani law.
            </p>
          ),
        },
        {
          id: "changes",
          heading: "Changes and law",
          body: (
            <p>
              We may update these terms; the date at the top shows the latest version, and orders follow the terms in place
              when they were placed. These terms are governed by the laws of Pakistan.
            </p>
          ),
        },
      ]}
    />
  );
}
