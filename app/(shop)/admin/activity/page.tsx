import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { getActivity } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Activity · Admin",
  robots: { index: false },
};

/* ACTIVITY (Stage 9): the admin log, newest first. Nothing here can be edited. */
export default function AdminActivityPage() {
  return (
    <AdminShell path="/admin/activity" title="Activity">
      {async () => {
        const items = await getActivity(100);
        return (
          <>
            <p className="mb-6 max-w-2xl text-ink/65">
              Every admin decision is recorded here automatically: approvals,
              rejections, paused shops, homepage picks and commission changes.
            </p>
            <ol className="divide-y divide-ink/10 rounded-[0.75rem] bg-paper ring-1 ring-ink/8">
              {items.length === 0 && (
                <li className="px-5 py-6 text-ink/55">Nothing yet.</li>
              )}
              {items.map((r) => (
                <li
                  key={r.id}
                  className="grid gap-1 px-5 py-4 sm:grid-cols-[11rem_1fr]"
                >
                  <time dateTime={r.at} className="text-sm text-ink/50">
                    {new Date(r.at).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                  <div>
                    <p>
                      <span className="font-semibold">{r.action}</span>
                      {" · "}
                      {r.targetHref ? (
                        <a
                          href={r.targetHref}
                          target="_blank"
                          rel="noreferrer"
                          className="underline underline-offset-4"
                        >
                          {r.target}
                        </a>
                      ) : (
                        r.target
                      )}
                      <span className="text-sm text-ink/50">
                        {" "}
                        · by {r.adminName}
                      </span>
                    </p>
                    {r.note && (
                      <p className="mt-1 text-sm text-ink/65">{r.note}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </>
        );
      }}
    </AdminShell>
  );
}
