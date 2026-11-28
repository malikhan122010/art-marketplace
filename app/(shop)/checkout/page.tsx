import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getLastAddress } from "@/lib/data/orders";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

/*
  CHECKOUT (Stage 10b). Needs a login (D41). The address is prefilled from
  the buyer's last order, or their profile. The bag itself is read in the
  browser (it lives on this device) and priced live.
*/
export default function CheckoutPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-14 lg:py-20">
      <Container>
        <p className="text-eyebrow text-ink/60">Shopping</p>
        <h1 className="text-display-lg mt-3">Checkout</h1>
        <div className="mt-10">
          <Suspense fallback={<p className="text-ink/60">Loading checkout…</p>}>
            <CheckoutContent />
          </Suspense>
        </div>
      </Container>
    </section>
  );
}

async function CheckoutContent() {
  const user = await requireUser("/checkout");
  const last = await getLastAddress();
  return (
    <CheckoutForm
      initial={{
        name: last?.name ?? user.fullName ?? "",
        phone: toLocal(last?.phone ?? user.phone ?? ""),
        city: last?.city ?? "",
        address: last?.address ?? "",
      }}
    />
  );
}

/** +923001234567 → 0300 1234567 */
function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}
