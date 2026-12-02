import type { Metadata } from "next";
import { LegalPage, Points } from "@/components/legal/LegalPage";
import { formatRate } from "@/lib/commission";
import { getPlatformSettings } from "@/lib/data/settings";
import { formatPKR } from "@/lib/money";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Seller agreement",
  description: `The rules for artists selling on ${site.name}: verification, listings, orders, commission and payments.`,
};

/* SELLER AGREEMENT (Stage 13a, draft per D54). Rate and COD limit come from platform_settings. */
export default async function SellerAgreementPage() {
  const { commissionRate, codMaxPKR, boostPricePKR, boostDays } = await getPlatformSettings();
  const rate = formatRate(commissionRate);
  return (
    <LegalPage
      eyebrow="Legal · for artists"
      title="Seller agreement"
      summary={
        <p>
          The rules for selling your work on {site.name}. You stay the seller of your work; we run the gallery, check
          quality and handle payments and disputes.
        </p>
      }
      related={[
        { href: "/sell", label: "Sell your artwork" },
        { href: "/terms", label: "Terms of use" },
        { href: "/privacy", label: "Privacy" },
      ]}
      sections={[
        {
          id: "joining",
          heading: "Joining",
          body: (
            <Points
              items={[
                "You apply with your shop details, portfolio photos and an identity check (CNIC and a selfie). We may call you.",
                "We may approve, ask for changes, or decline an application, and we tell you why.",
                "One shop per person. The work you sell must be your own.",
              ]}
            />
          ),
        },
        {
          id: "listings",
          heading: "Listings",
          body: (
            <Points
              items={[
                "Every new listing is reviewed before it goes live. Big changes (photos, title, kind, medium, size, description) are reviewed again.",
                "Describe each piece honestly: real photos, true size, medium and condition. Prints must be listed as prints; an original must be the only one.",
                "Price, stock, shipping fee, dispatch time and Cash on Delivery can be changed at any time.",
                "We may take down listings that break these rules, and tell you why.",
              ]}
            />
          ),
        },
        {
          id: "orders",
          heading: "Orders",
          body: (
            <Points
              items={[
                "Confirm new orders within 3 days, or they're cancelled automatically.",
                "Dispatch within the time shown on the piece, well packed, and add the courier and tracking number.",
                "If you can't fulfil an order, decline it with a reason before dispatch; the buyer is refunded. Frequent declines are reviewed.",
                <>Cash on Delivery parcels can be up to {formatPKR(codMaxPKR)}. Report refused parcels from your Orders page.</>,
              ]}
            />
          ),
        },
        {
          id: "problems",
          heading: "Problems and returns",
          body: (
            <p>
              Buyers can report a piece as damaged or not as described within 3 days of delivery, with photos. You can
              agree (the buyer returns it and is refunded in full) or explain why you disagree, in which case our team
              decides. For Cash on Delivery orders, you return the money to the buyer once the piece is back.
            </p>
          ),
        },
        {
          id: "custom",
          heading: "Custom orders",
          body: (
            <p>
              If you take custom orders, you quote a price, time and a deposit of 30–50%. Once you start work, the deposit
              is yours if the buyer cancels. If you can&rsquo;t finish, the buyer gets the full deposit back.
            </p>
          ),
        },
        {
          id: "commission",
          heading: "Commission",
          body: (
            <Points
              items={[
                <>Our commission is <strong>{rate}</strong> of the price of each completed sale (shipping not included). Each order keeps the rate in force when it was placed.</>,
                "There are no listing or monthly fees.",
                "Refunded orders don't count.",
              ]}
            />
          ),
        },
        {
          id: "boosts",
          heading: "Boosts (optional paid placement)",
          body: (
            <Points
              items={[
                <>A boost shows one of your pieces first in its category and on Explore for <strong>{boostDays} days</strong>, for <strong>{formatPKR(boostPricePKR)}</strong> (the price shown when you boost).</>,
                "Boosted pieces carry a \"Promoted\" tag so buyers know it is a paid spot. A boost changes where a piece is shown, not how it is checked or sold.",
                "You pay by Easypaisa to the account shown on your dashboard and enter the transaction ID. The boost starts once we have found the payment; if we can't find it, we tell you why.",
                "A boost can't be paused or moved to another piece. If your piece is taken down for breaking these rules, the boost is not refunded; if we remove it by mistake, we refund it or add the days back.",
              ]}
            />
          ),
        },
        {
          id: "payments",
          heading: "Getting paid and paying commission",
          body: (
            <Points
              items={[
                "Online payments: we keep the commission and pay you the rest on a regular schedule.",
                "Cash on Delivery: the courier pays you the cash. Each month you receive a statement of the commission on last month's delivered Cash on Delivery orders, due by the 10th.",
                "Pay by the methods shown on your Earnings page and enter the transaction reference; we confirm it.",
                "If a payment is more than 30 days late, Cash on Delivery is switched off for your pieces; after 60 days your shop is paused. Both lift as soon as the payment is confirmed. Tell us early if you need more time.",
              ]}
            />
          ),
        },
        {
          id: "conduct",
          heading: "Your shop and conduct",
          body: (
            <Points
              items={[
                "Be respectful with buyers, and keep conversations about orders inside the website.",
                "Don't ask buyers to pay outside the website for pieces found here.",
                "We may pause a shop for serious or repeated breaches, with a reason. Pausing hides the shop; nothing is deleted.",
                "You keep the copyright to your work. You let us show your photos and shop on the website and in promotion of the gallery.",
              ]}
            />
          ),
        },
      ]}
    />
  );
}
