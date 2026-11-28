import { ChevronRight } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { CustomStatusBadge } from "@/components/custom/CustomBits";
import type { CustomSummary } from "@/lib/data/custom";
import { formatPKR } from "@/lib/money";

/* A list of custom requests for the buyer or the artist (Stage 11c). */
export function CustomList({ rows, view, base }: { rows: CustomSummary[]; view: "buyer" | "artist"; base: string }) {
  return (
    <ul className="grid gap-3">
      {rows.map((r) => (
        <li key={r.id}>
          <TransitionLink
            href={`${base}/${r.id}`}
            className="flex items-center gap-4 rounded-[0.75rem] bg-paper p-4 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)] sm:p-5"
          >
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold tabular-nums">{r.number}</span>
                <CustomStatusBadge status={r.status} view={view} />
              </span>
              <span className="mt-1 block truncate font-display text-lg">{r.title}</span>
              <span className="block text-sm text-ink/55">
                {view === "buyer" ? `with ${r.artist.name}` : ""}
                {r.quotePrice ? `${view === "buyer" ? " · " : ""}${formatPKR(r.quotePrice)}` : ""}
              </span>
            </span>
            <ChevronRight size={18} aria-hidden className="shrink-0 text-ink/40" />
          </TransitionLink>
        </li>
      ))}
    </ul>
  );
}
