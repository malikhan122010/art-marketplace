import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountNav } from "@/components/account/AccountNav";
import { AddressBook } from "@/components/account/AddressBook";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { getMyAddresses } from "@/lib/data/addresses";

export const metadata: Metadata = {
  title: "Saved addresses",
  robots: { index: false },
};

/* SAVED ADDRESSES (Stage 11a). */
export default function AddressesPage() {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container>
        <p className="text-eyebrow text-ink/60">Your account</p>
        <h1 className="text-display-lg mt-3">Saved addresses</h1>
        <Suspense fallback={<p className="mt-10 text-ink/60">Loading…</p>}>
          <Content />
        </Suspense>
      </Container>
    </section>
  );
}

async function Content() {
  const user = await requireUser("/account/addresses");
  const addresses = await getMyAddresses();
  return (
    <>
      <AccountNav />
      <div className="mt-10">
        <AddressBook
          addresses={addresses}
          defaultName={user.fullName ?? ""}
          defaultPhone={toLocal(user.phone ?? "")}
        />
      </div>
    </>
  );
}

function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}
