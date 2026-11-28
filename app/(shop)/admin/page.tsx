import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { formatRate } from "@/lib/commission";
import { getActivity, getAdminOverview } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/* ADMIN OVERVIEW (Stage 9): what needs attention, key numbers, latest actions. */
export default function AdminOverviewPage() {
  return (
    <AdminShell path="/admin" title="Gallery overview">
      {async () => {
        const [o, recent] = await Promise.all([
          getAdminOverview(),
          getActivity(6),
        ]);
        const todo = [
          {
            href: "/admin/applications",
            n: o.pendingApplications,
            label: "artist applications waiting",
          },
          {
            href: "/admin/listings",
            n: o.pendingListings,
            label: "new listings waiting",
          },
        ];
        const stats = [
          ["Live artists", o.liveArtists],
          ["Live artworks", o.liveArtworks],
          ["Paused shops", o.pausedShops],
          ["Accounts", o.accounts],
          ["Commission", formatRate(o.commissionRate)],
        ] as const;
        return (
          <div className="grid gap-12">
            <section aria-labelledby="todo">
              <h2 id="todo" className="font-display text-2xl">
                Needs your attention
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {todo.map((t) => (
                  <TransitionLink
                    key={t.href}
                    href={t.href}
                    className="group flex items-center justify-between gap-4 rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-[0_20px_40px_-26px_rgb(22_19_15/0.5)]"
                  >
                    <span>
                      <span
                        className={`font-display text-4xl tabular-nums ${t.n ? "" : "text-ink/35"}`}
                      >
                        {t.n}
                      </span>
                      <span className="mt-1 block text-ink/65">{t.label}</span>
                    </span>
                    <ArrowRight
                      className="text-ink/40 transition-transform group-hover:translate-x-1"
                      aria-hidden
                    />
                  </TransitionLink>
                ))}
              </div>
            </section>

            <section aria-labelledby="numbers">
              <h2 id="numbers" className="font-display text-2xl">
                The gallery today
              </h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
                {stats.map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8"
                  >
                    <dt className="text-sm text-ink/60">{k}</dt>
                    <dd className="mt-1 font-display text-3xl tabular-nums">
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="recent">
              <div className="flex items-end justify-between gap-4">
                <h2 id="recent" className="font-display text-2xl">
                  Latest admin actions
                </h2>
                <TransitionLink
                  href="/admin/activity"
                  className="text-sm font-semibold underline underline-offset-4"
                >
                  See all
                </TransitionLink>
              </div>
              <ul className="mt-4 divide-y divide-ink/10 rounded-[0.75rem] bg-paper ring-1 ring-ink/8">
                {recent.length === 0 && (
                  <li className="px-5 py-4 text-ink/55">Nothing yet.</li>
                )}
                {recent.map((r) => (
                  <li
                    key={r.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3.5 text-sm"
                  >
                    <span>
                      <span className="font-semibold">{r.action}</span> ·{" "}
                      {r.target}
                    </span>
                    <span className="text-ink/50">
                      {new Date(r.at).toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        );
      }}
    </AdminShell>
  );
}
