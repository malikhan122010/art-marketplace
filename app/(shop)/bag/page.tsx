import type { Metadata } from "next";
import { BagView } from "@/components/shop/BagView";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Your bag",
  robots: { index: false },
};

/* YOUR BAG (Stage 10a). The bag lives on this device; the page fills in live prices. */
export default function BagPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-14 lg:py-20">
      <Container>
        <p className="text-eyebrow text-ink/60">Shopping</p>
        <h1 className="text-display-lg mt-3">Your bag</h1>
        <div className="mt-10">
          <BagView />
        </div>
      </Container>
    </section>
  );
}
