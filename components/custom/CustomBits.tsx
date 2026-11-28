import type { CustomDetail, CustomStatus } from "@/lib/data/custom";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/* Shared pieces for custom request pages (Stage 11c). Server-safe. */

const STATUS: Record<CustomStatus, { buyer: string; artist: string; tone: string }> = {
  requested: { buyer: "Waiting for quote", artist: "New request", tone: "bg-saffron/25" },
  quoted: { buyer: "Quote received", artist: "Quote sent", tone: "bg-indigo/15" },
  accepted: { buyer: "Deposit paid", artist: "Ready to start", tone: "bg-saffron/25" },
  in_progress: { buyer: "In progress", artist: "In progress", tone: "bg-pista/30" },
  ready: { buyer: "Ready: pay the rest", artist: "Waiting for payment", tone: "bg-saffron/25" },
  ordered: { buyer: "Ordered", artist: "In Orders", tone: "bg-indigo/15" },
  completed: { buyer: "Delivered", artist: "Delivered", tone: "bg-pista/45" },
  declined: { buyer: "Declined", artist: "Declined", tone: "bg-ink/10" },
  cancelled: { buyer: "Cancelled", artist: "Cancelled", tone: "bg-ink/10" },
};

export function CustomStatusBadge({ status, view }: { status: CustomStatus; view: "buyer" | "artist" }) {
  const s = STATUS[status];
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", s.tone)}>{s[view]}</span>;
}

export function BriefCard({ r }: { r: CustomDetail }) {
  const budget =
    r.budgetMin && r.budgetMax
      ? `${formatPKR(r.budgetMin)} – ${formatPKR(r.budgetMax)}`
      : r.budgetMax
        ? `up to ${formatPKR(r.budgetMax)}`
        : r.budgetMin
          ? `from ${formatPKR(r.budgetMin)}`
          : null;
  return (
    <section className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6" aria-label="The brief">
      <p className="text-eyebrow text-ink/50">The brief</p>
      <p className="mt-3 text-[0.9375rem] leading-relaxed whitespace-pre-line">{r.brief}</p>
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {r.sizeText && <Item k="Size" v={r.sizeText} />}
        {budget && <Item k="Budget" v={budget} />}
        {r.wantedBy && <Item k="Needed by" v={day(r.wantedBy)} />}
        {r.shipCity && <Item k="Delivery city" v={r.shipCity} />}
      </dl>
      {r.refs.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          {r.refs.map((src, i) => (
            <a key={i} href={src} target="_blank" rel="noreferrer" className="block size-24 rounded-[0.375rem] bg-mat-ivory p-1.5" aria-label={`Reference photo ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- short-lived private link */}
              <img src={src} alt="" className="size-full object-contain" />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

export function QuoteCard({ r }: { r: CustomDetail }) {
  const q = r.quote;
  if (!q) return null;
  return (
    <section className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6" aria-label="The quote">
      <p className="text-eyebrow text-ink/50">The quote</p>
      <dl className="mt-3 grid gap-2 text-[0.9375rem]">
        <Row k="Price" v={formatPKR(q.price)} strong />
        <Row k={`Deposit (${q.depositPct}%)`} v={`${formatPKR(q.deposit)}${r.depositStatus === "paid" ? " · paid" : r.depositStatus === "refunded" ? " · refunded" : r.depositStatus === "kept" ? " · kept" : ""}`} />
        <Row k="Shipping" v={q.shipping ? formatPKR(q.shipping) : "Free"} />
        <Row k="Ready in" v={`${q.days} days after starting`} />
      </dl>
      {q.note && <p className="mt-3 text-sm leading-relaxed text-ink/70 whitespace-pre-line">{q.note}</p>}
    </section>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-ink/50">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink/60">{k}</dt>
      <dd className={cn("tabular-nums", strong && "font-semibold")}>{v}</dd>
    </div>
  );
}
function day(d: string) {
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
}

export const OPEN_STATUSES: CustomStatus[] = ["requested", "quoted", "accepted", "in_progress", "ready"];
