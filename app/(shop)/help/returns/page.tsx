import type { Metadata } from "next";
import { LegalPage, Points } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Returns & refunds",
  description: "What to do if a piece arrives damaged or isn't as described, and how refunds work.",
};

/* RETURNS & REFUNDS (Stage 13a): explains D10, D45, D46, D48 and D9 (custom deposits). */
export default function ReturnsPage() {
  return (
    <LegalPage
      eyebrow="Help · policy"
      title="Returns & refunds"
      summary={
        <p>
          Original art is one of a kind, so we don&rsquo;t offer change-of-mind returns. But if a piece arrives damaged
          or isn&rsquo;t what was described, you get a full refund.
        </p>
      }
      related={[
        { href: "/help/shipping", label: "Shipping & delivery" },
        { href: "/help/custom-orders", label: "Custom orders" },
        { href: "/terms", label: "Terms" },
      ]}
      sections={[
        {
          id: "before",
          heading: "Before it ships: cancel for free",
          body: (
            <Points
              items={[
                "You can cancel any order until the artist marks it dispatched. Online payments are refunded in full.",
                "If the artist doesn't confirm your order within 3 days, or can't fulfil it, the order is cancelled and you're refunded in full.",
              ]}
            />
          ),
        },
        {
          id: "problem",
          heading: "Damaged or not as described",
          body: (
            <>
              <p>Within 3 days of delivery, open the order in Your orders and press &ldquo;Report a problem&rdquo;. Choose:</p>
              <Points
                items={[
                  <><strong>Arrived damaged</strong>: broken, torn, dented or scratched in transit.</>,
                  <><strong>Not as described</strong>: clearly different from the photos or description (for example a print sold as an original, a different size or medium).</>,
                ]}
              />
              <p>
                Add 1 to 4 photos showing the problem, including the packaging if it was damaged. Please keep the piece
                and its packaging until the report is settled.
              </p>
            </>
          ),
        },
        {
          id: "what-happens",
          heading: "What happens next",
          body: (
            <Points
              items={[
                "The artist sees your report and either agrees, or explains why they disagree.",
                "If they disagree, our team looks at both sides and decides. Both of you see the decision and the reason.",
                "If the refund is agreed, you send the piece back and enter the courier and tracking number.",
                "When the piece arrives back, you're refunded in full, including shipping.",
              ]}
            />
          ),
        },
        {
          id: "how-refunded",
          heading: "How refunds are paid",
          body: (
            <Points
              items={[
                "Online payments are refunded to the way you paid.",
                "Cash on Delivery orders are refunded by the artist (for example by bank transfer or Easypaisa), arranged through our team.",
              ]}
            />
          ),
        },
        {
          id: "custom",
          heading: "Custom pieces",
          body: (
            <p>
              The same damaged / not-as-described protection applies. A custom piece made to your brief can&rsquo;t be
              returned because you changed your mind. The deposit rules are explained in Custom orders.
            </p>
          ),
        },
        {
          id: "late",
          heading: "After 3 days",
          body: (
            <p>
              Reports can be opened online for 3 days after delivery. If you find a problem later, please contact us. We
              look at every case, but can&rsquo;t promise a refund.
            </p>
          ),
        },
      ]}
    />
  );
}
