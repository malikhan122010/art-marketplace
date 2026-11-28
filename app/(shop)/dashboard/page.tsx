import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  ImagePlus,
  MessageSquareQuote,
  Palette,
  Package,
  PencilLine,
  PhoneCall,
  Store,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  dayName,
  getMyCommissionAlert,
  monthName,
} from "@/lib/data/commission";
import { formatPKR } from "@/lib/money";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth";
import { ReviewFeedback } from "@/components/dashboard/ReviewFeedback";
import { getMyApplication } from "@/lib/data/artist-application";

export const metadata: Metadata = {
  title: "Artist dashboard",
  robots: { index: false },
};

/*
  ARTIST DASHBOARD (Stage 8). Needs a login. Shows where you are:
  no shop yet → apply; under review / needs changes / approved / not approved.
  Shop editing (8b) and artwork upload (8c) join the approved view next.
*/
export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-16 lg:py-24">
      <Container>
        <p className="text-eyebrow text-ink/60">Artist dashboard</p>
        <Suspense fallback={<p className="mt-6 text-ink/60">Loading…</p>}>
          <DashboardContent searchParams={searchParams} />
        </Suspense>
      </Container>
    </section>
  );
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const user = await requireUser("/dashboard");
  const [mine, { applied }] = await Promise.all([
    getMyApplication(user.id),
    searchParams,
  ]);
  const due =
    mine &&
    (mine.shop.status === "approved" || mine.shop.status === "suspended")
      ? await getMyCommissionAlert(mine.shop.id)
      : null;

  if (!mine) {
    return (
      <div className="mt-4 max-w-2xl">
        <h1 className="text-display-lg">Open your shop</h1>
        <p className="text-lead mt-6 text-ink/70">
          Apply in about ten minutes: your shop details, a few photos of your
          work and a quick identity check. Our team reviews every artist by
          hand.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Button href="/dashboard/apply" variant="accent" size="lg">
            Start your application
          </Button>
          <Button href="/sell" variant="outline" size="lg">
            How selling works
          </Button>
        </div>
      </div>
    );
  }

  const { shop, application } = mine;
  const status = {
    pending: {
      icon: Clock,
      title: "Your application is under review",
      text: "Thank you! Our team is looking at your work. We'll call you on your mobile number to confirm it, then let you know here.",
      tone: "bg-paper",
    },
    changes_requested: {
      icon: PencilLine,
      title: "A few changes needed",
      text: "Our team reviewed your application and found a few things to fix. Once they're fixed, send it again and we'll take another look.",
      tone: "bg-saffron/15 ring-saffron/40",
    },
    approved: {
      icon: CheckCircle2,
      title: "Your shop is approved",
      text: "Welcome to the gallery! Your artist page is live. Make it yours, then add your first artworks.",
      tone: "bg-pista/20 ring-pista/50",
    },
    rejected: {
      icon: XCircle,
      title: "Not approved this time",
      text: "Thank you for applying. Our team couldn't approve this application.",
      tone: "bg-paper",
    },
    suspended: {
      icon: XCircle,
      title: "Your shop is paused",
      text: "Please contact us to find out more.",
      tone: "bg-paper",
    },
  }[shop.status];
  const Icon = status.icon;

  return (
    <div className="mt-4 max-w-3xl">
      <h1 className="text-display-lg">{shop.name}</h1>
      <p className="mt-2 text-ink/60">/artists/{shop.slug}</p>

      {applied && shop.status === "pending" && (
        <p
          role="status"
          className="mt-6 rounded-[0.5rem] bg-pista/25 px-4 py-3 text-sm"
        >
          Application sent. Thank you!
        </p>
      )}

      <div
        className={`mt-8 flex gap-5 rounded-[0.75rem] p-6 ring-1 ring-ink/8 sm:p-8 ${status.tone}`}
      >
        <Icon aria-hidden size={26} className="mt-1 shrink-0" />
        <div>
          <h2 className="font-display text-2xl">{status.title}</h2>
          <p className="mt-2 leading-relaxed text-ink/75">{status.text}</p>
          {shop.status === "changes_requested" && application && (
            <div className="mt-5">
              <ReviewFeedback
                reasons={application.reviewReasons}
                note={application.reviewNote}
              />
            </div>
          )}
          {(shop.status === "pending" ||
            shop.status === "changes_requested") && (
            <div className="mt-6">
              <Button
                href="/dashboard/apply"
                variant={
                  shop.status === "changes_requested" ? "accent" : "outline"
                }
              >
                {shop.status === "changes_requested"
                  ? "Update your application"
                  : "Edit your application"}
              </Button>
            </div>
          )}
        </div>
      </div>

      {due && (
        <div
          role={due.daysLate > 0 ? "alert" : "status"}
          className={
            due.daysLate > 0
              ? "mt-6 rounded-[0.75rem] bg-madder/10 p-5 ring-1 ring-madder/30"
              : "mt-6 rounded-[0.75rem] bg-saffron/15 p-5 ring-1 ring-saffron/40"
          }
        >
          <p className="font-semibold">
            {due.daysLate > 0
              ? `Commission for ${monthName(due.month)} is ${due.daysLate} days late (${formatPKR(due.commission)}).`
              : `Commission for ${monthName(due.month)}: ${formatPKR(due.commission)}, due ${dayName(due.dueDate)}.`}
          </p>
          <p className="mt-1 text-sm text-ink/70">
            {due.daysLate > 0
              ? "After 30 days late Cash on Delivery is switched off for your pieces; after 60 days the shop is paused."
              : "Pay by Easypaisa or the payment link, then enter the transaction ID."}{" "}
            <TransitionLink
              href="/dashboard/earnings"
              className="font-semibold underline underline-offset-4"
            >
              Pay now
            </TransitionLink>
          </p>
        </div>
      )}

      {(shop.status === "approved" || shop.status === "suspended") && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TransitionLink
            href="/dashboard/earnings"
            className="group rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)]"
          >
            <Wallet aria-hidden size={22} />
            <p className="mt-4 font-display text-xl">Earnings</p>
            <p className="mt-1 text-sm text-ink/60">
              Sales, monthly commission statements and payments.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
              Open
            </span>
          </TransitionLink>
          <TransitionLink
            href="/dashboard/requests"
            className="group rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)]"
          >
            <Palette aria-hidden size={22} />
            <p className="mt-4 font-display text-xl">Custom requests</p>
            <p className="mt-1 text-sm text-ink/60">
              Briefs from buyers, your quotes and work in progress.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
              Open
            </span>
          </TransitionLink>
          <TransitionLink
            href="/dashboard/reviews"
            className="group rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)]"
          >
            <MessageSquareQuote aria-hidden size={22} />
            <p className="mt-4 font-display text-xl">Reviews</p>
            <p className="mt-1 text-sm text-ink/60">
              What buyers say about your work, and your replies.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
              Open
            </span>
          </TransitionLink>
          <TransitionLink
            href="/dashboard/orders"
            className="group rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)]"
          >
            <Package aria-hidden size={22} />
            <p className="mt-4 font-display text-xl">Orders</p>
            <p className="mt-1 text-sm text-ink/60">
              Confirm, dispatch and track what buyers ordered.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
              Open
            </span>
          </TransitionLink>
          {shop.status === "approved" && (
            <>
              <TransitionLink
                href="/dashboard/shop"
                className="group rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)]"
              >
                <Store aria-hidden size={22} />
                <p className="mt-4 font-display text-xl">Shop profile</p>
                <p className="mt-1 text-sm text-ink/60">
                  Photo, bio, story and custom orders.
                </p>
                <span className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
                  Edit
                </span>
              </TransitionLink>
              <TransitionLink
                href="/dashboard/artworks"
                className="group rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)]"
              >
                <ImagePlus aria-hidden size={22} />
                <p className="mt-4 font-display text-xl">Your artworks</p>
                <p className="mt-1 text-sm text-ink/60">
                  Add pieces, see what&rsquo;s live or in review.
                </p>
                <span className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
                  Open
                </span>
              </TransitionLink>
              <a
                href={`/artists/${shop.slug}`}
                target="_blank"
                rel="noreferrer"
                className="group rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)]"
              >
                <ExternalLink aria-hidden size={22} />
                <p className="mt-4 font-display text-xl">Public page</p>
                <p className="mt-1 text-sm text-ink/60">
                  See exactly what buyers see.
                </p>
                <span className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
                  Open ↗
                </span>
              </a>
            </>
          )}
        </div>
      )}

      {application && shop.status !== "approved" && (
        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8">
            <dt className="text-sm text-ink/60">Sent</dt>
            <dd className="mt-1 font-semibold">
              {fmt(application.submittedAt)}
            </dd>
          </div>
          <div className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8">
            <dt className="text-sm text-ink/60">Portfolio</dt>
            <dd className="mt-1 font-semibold">
              {application.portfolioPhotos.length} photos
            </dd>
          </div>
          <div className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8">
            <dt className="flex items-center gap-1.5 text-sm text-ink/60">
              <PhoneCall aria-hidden size={14} /> Phone
            </dt>
            <dd className="mt-1 font-semibold">
              {application.phoneConfirmed ? "Confirmed" : "We'll call you"}
            </dd>
          </div>
        </dl>
      )}

      <p className="mt-10 text-sm text-ink/60">
        Questions?{" "}
        <TransitionLink
          href="/sell#faq"
          className="font-semibold text-ink underline underline-offset-4"
        >
          Read the artist FAQ
        </TransitionLink>
      </p>
    </div>
  );
}
