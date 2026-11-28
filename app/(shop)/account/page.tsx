import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgeCheck, LogOut, Package, Phone, ShieldCheck, Store } from "lucide-react";
import { AccountNav } from "@/components/account/AccountNav";
import { ProfileForm } from "@/components/account/ProfileForm";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { logOut } from "@/lib/actions/auth";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false },
};

/*
  YOUR ACCOUNT (Stage 7c). The page frame is static; everything personal is
  read on the server at request time inside <Suspense>, after checking who is
  logged in. Orders, wishlist and addresses join in Stages 10–11.
*/
export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container>
        <p className="text-eyebrow text-ink/60">Your account</p>
        <Suspense
          fallback={<p className="mt-6 text-ink/60">Loading your account…</p>}
        >
          <AccountContent searchParams={searchParams} />
        </Suspense>
      </Container>
    </section>
  );
}

async function AccountContent({
  searchParams,
}: {
  searchParams: PageProps<"/account">["searchParams"];
}) {
  const user = await requireUser("/account");
  const { updated } = await searchParams;
  const first = user.fullName?.split(" ")[0];

  return (
    <>
      <h1 className="text-display-lg mt-4">
        {first ? `Hello, ${first}` : "Hello"}
      </h1>
      <AccountNav />
      {updated === "password" && (
        <p
          role="status"
          className="mt-6 max-w-xl rounded-[0.5rem] bg-pista/25 px-4 py-3 text-sm"
        >
          Your new password is saved.
        </p>
      )}

      <div className="mt-12 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8">
          <h2 className="font-display text-2xl">Your details</h2>
          <p className="mt-1 text-sm text-ink/60">
            {user.email}
            {user.viaGoogle && " · signed in with Google"}
          </p>
          <div className="mt-6">
            <ProfileForm
              fullName={user.fullName ?? ""}
              phone={user.phone ? toLocal(user.phone) : ""}
            />
          </div>
        </div>

        <div className="grid content-start gap-4">
          <TransitionLink
            href="/account/orders"
            className="flex gap-4 rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)]"
          >
            <Package aria-hidden size={20} className="mt-0.5 shrink-0 text-ink/60" />
            <div>
              <p className="font-semibold">Your orders</p>
              <p className="mt-1 text-sm text-ink/70">Follow your parcels, cancel before dispatch.</p>
            </div>
          </TransitionLink>
          <div className="flex gap-4 rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8">
            <Phone
              aria-hidden
              size={20}
              className="mt-0.5 shrink-0 text-ink/60"
            />
            <div>
              <p className="font-semibold">Mobile number</p>
              {user.phone ? (
                user.phoneVerified ? (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/70">
                    <BadgeCheck aria-hidden size={16} className="text-pista" />{" "}
                    Confirmed
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-ink/70">
                    Not confirmed yet. We&rsquo;ll check it with a quick SMS
                    code at your first Cash on Delivery order.
                  </p>
                )
              ) : (
                <p className="mt-1 text-sm text-ink/70">
                  Add your number on the left for delivery updates.
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-4 rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8">
            <Store
              aria-hidden
              size={20}
              className="mt-0.5 shrink-0 text-ink/60"
            />
            <div>
              <p className="font-semibold">Sell your artwork</p>
              <p className="mt-1 text-sm text-ink/70">
                Apply with a few shop details, photos of your work and a quick
                identity check.
              </p>
              <TransitionLink
                href="/dashboard"
                className="mt-2 inline-block text-sm font-semibold underline underline-offset-4"
              >
                Go to your artist dashboard
              </TransitionLink>
            </div>
          </div>

          {user.role === "admin" && (
            <div className="flex gap-4 rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8">
              <ShieldCheck
                aria-hidden
                size={20}
                className="mt-0.5 shrink-0 text-indigo"
              />
              <div>
                <p className="flex items-center gap-2 font-semibold">
                  Admin <Badge tone="accent">You</Badge>
                </p>
                <TransitionLink
                  href="/admin"
                  className="mt-1 inline-block text-sm font-semibold underline underline-offset-4"
                >
                  Open the admin area
                </TransitionLink>
              </div>
            </div>
          )}

          <form action={logOut}>
            <button
              type="submit"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-ink/20 px-5 text-sm font-semibold transition-colors hover:border-ink/60"
            >
              <LogOut aria-hidden size={16} /> Log out
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

/** +923001234567 → 0300 1234567 (how people in Pakistan write it) */
function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}
