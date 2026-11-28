import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyAddresses } from "@/lib/data/addresses";
import { getLastAddress } from "@/lib/data/orders";
import { getMyCodBlockedPhones, getMyVerifiedPhones } from "@/lib/data/phones";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

/*
  CHECKOUT (Stage 10b). Needs a login (D41). The address is prefilled from
  the buyer's default saved address, else their last order, else their
  profile; other saved addresses can be picked (Stage 11a). The bag itself is read in the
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
  const [saved, last, verifiedPhones, blockedPhones] = await Promise.all([
    getMyAddresses(),
    getLastAddress(),
    getMyVerifiedPhones(),
    getMyCodBlockedPhones(),
  ]);
  const def = saved.find((a) => a.isDefault) ?? saved[0];
  const start = def ?? last;
  return (
    <CheckoutForm
      saved={saved.map((a) => ({ ...a, phone: toLocal(a.phone) }))}
      initialSavedId={def?.id ?? null}
      verifiedPhones={verifiedPhones}
      blockedPhones={blockedPhones}
      initial={{
        name: start?.name ?? user.fullName ?? "",
        phone: toLocal(start?.phone ?? user.phone ?? ""),
        city: start?.city ?? "",
        address: start?.address ?? "",
      }}
    />
  );
}

/** +923001234567 → 0300 1234567 */
function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}
