import type { Metadata } from "next";
import { LegalPage, Points } from "@/components/legal/LegalPage";
import { getPlatformSettings } from "@/lib/data/settings";
import { formatPKR } from "@/lib/money";

export const metadata: Metadata = {
  title: "Cash on Delivery",
  description: "Pay in cash when your artwork arrives: which pieces qualify, the limit, and the one-time phone check.",
};

/* CASH ON DELIVERY (Stage 13a): explains D43, D44 (artist side), 12a phone codes and D53 refusals. */
export default async function CodHelpPage() {
  const { codMaxPKR } = await getPlatformSettings();
  return (
    <LegalPage
      legal={false}
      eyebrow="Help"
      title="Cash on Delivery"
      summary={<p>Pay the courier in cash when your artwork arrives, on eligible pieces across Pakistan.</p>}
      related={[
        { href: "/help/shipping", label: "Shipping & delivery" },
        { href: "/help/returns", label: "Returns & refunds" },
      ]}
      sections={[
        {
          id: "which",
          heading: "Which orders can be paid in cash",
          body: (
            <Points
              items={[
                "Each piece shows whether the artist accepts Cash on Delivery.",
                <>Each artist&rsquo;s parcel can be up to {formatPKR(codMaxPKR)} (pieces plus shipping). Larger parcels are paid online.</>,
                "One payment method covers your whole checkout: if any parcel can't be paid in cash, the checkout is paid online.",
              ]}
            />
          ),
        },
        {
          id: "phone",
          heading: "A quick phone check, once",
          body: (
            <p>
              Before your first cash order to a mobile number, we send a 6-digit code to that number. Entering it confirms
              the order is real, which matters to artists who pack and ship before being paid. Each number only needs it
              once. Online payments never need it.
            </p>
          ),
        },
        {
          id: "paying",
          heading: "Paying the courier",
          body: (
            <p>
              Keep the exact amount ready (shown on your order). The courier collects the cash on behalf of the artist.
              Please check the parcel is intact before paying where the courier allows it.
            </p>
          ),
        },
        {
          id: "refusals",
          heading: "Refusing a parcel",
          body: (
            <>
              <p>
                Refusing a Cash on Delivery parcel costs the artist two-way shipping and their time. If you no longer want
                a piece, please cancel the order before it&rsquo;s dispatched instead; that&rsquo;s always free.
              </p>
              <p>
                Refusals reported by artists are checked by our team. After 3 confirmed refusals, a phone number can only
                pay online. One refusal alone never counts against you, and we&rsquo;re happy to hear your side.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
