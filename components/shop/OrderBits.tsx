import Image from "next/image";
import { Clock } from "lucide-react";
import type { OrderView } from "@/lib/data/orders";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/* Small shared pieces for order pages (buyer and artist). Stage 10c. */

const STATUS: Record<string, { label: string; tone: string; icon?: boolean }> = {
  awaiting_payment: { label: "Awaiting payment", tone: "bg-saffron/20", icon: true },
  placed: { label: "New", tone: "bg-saffron/25" },
  confirmed: { label: "Confirmed", tone: "bg-pista/30" },
  dispatched: { label: "On the way", tone: "bg-indigo/15" },
  delivered: { label: "Delivered", tone: "bg-pista/45" },
  cancelled: { label: "Cancelled", tone: "bg-ink/10" },
  refused: { label: "Refused at door", tone: "bg-madder/15" },
};

export function StatusBadge({ status, buyerView = false }: { status: string; buyerView?: boolean }) {
  const s = STATUS[status] ?? { label: status, tone: "bg-ink/10" };
  const label = buyerView && status === "placed" ? "Placed" : s.label;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", s.tone)}>
      {s.icon && <Clock size={12} aria-hidden />}
      {label}
    </span>
  );
}

export const matBg = (m: string) =>
  m === "charcoal" ? "bg-mat-charcoal" : m === "stone" ? "bg-mat-stone" : "bg-mat-ivory";

export function OrderItems({ items, size = 20 }: { items: OrderView["items"]; size?: 14 | 20 }) {
  return (
    <ul className="divide-y divide-ink/8">
      {items.map((i) => (
        <li key={i.slug} className="flex items-center gap-4 py-3">
          <span className={cn("relative shrink-0 rounded-[0.375rem] p-1.5", size === 20 ? "size-20" : "size-14", matBg(i.mat))}>
            {i.image && (
              <span className="relative block size-full">
                <Image src={i.image} alt="" fill sizes="80px" className="object-contain" />
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg leading-snug italic">{i.title}</span>
            {i.qty > 1 && <span className="text-sm text-ink/60">× {i.qty}</span>}
          </span>
          <span className="tabular-nums">{formatPKR(i.price * i.qty)}</span>
        </li>
      ))}
    </ul>
  );
}

const EVENT_LABEL: Record<string, string> = {
  awaiting_payment: "Waiting for payment",
  placed: "Order placed",
  paid: "Paid",
  confirmed: "Confirmed by the artist",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  refused: "Refused at the door",
  issue: "Problem reported",
};

export function Timeline({ events }: { events: OrderView["events"] }) {
  return (
    <ol className="relative grid gap-4 border-l border-ink/15 pl-5">
      {events.map((e, n) => (
        <li key={n} className="relative">
          <span
            aria-hidden
            className={cn(
              "absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full ring-4 ring-paper",
              n === events.length - 1 ? "bg-ink" : "bg-ink/30",
            )}
          />
          <p className="text-sm font-semibold">{EVENT_LABEL[e.status] ?? e.status}</p>
          <p className="text-xs text-ink/60">{formatWhen(e.at)}</p>
          {e.note && <p className="mt-0.5 text-sm text-ink/70">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}

export function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Karachi",
  }).format(new Date(iso));
}

export function formatDay(iso: string) {
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }).format(
    new Date(iso),
  );
}

/** +923001234567 → 0300 1234567 */
export function toLocalPhone(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}
