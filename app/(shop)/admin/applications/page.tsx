import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { ApplicationReview } from "@/components/admin/ApplicationReview";
import { PurgeButton } from "@/components/admin/PurgeButton";
import {
  getApplications,
  getDueVerificationFiles,
} from "@/lib/data/admin-review";
import { getCategories } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Applications · Admin",
  robots: { index: false },
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const LABEL: Record<string, string> = {
  approved: "Approved",
  changes_requested: "Sent back",
  rejected: "Rejected",
  pending: "Re-sent",
  suspended: "Paused",
};

/* ARTIST APPLICATIONS (Stage 8d queue, own page from Stage 9). */
export default function ApplicationsPage() {
  return (
    <AdminShell path="/admin/applications" title="Artist applications">
      {async () => {
        const [pending, decided, due, categories] = await Promise.all([
          getApplications("pending"),
          getApplications("decided"),
          getDueVerificationFiles(),
          getCategories(),
        ]);
        const worldNames = Object.fromEntries(
          categories.map((c) => [c.slug, c.name]),
        );
        return (
          <div className="grid gap-14">
            <section>
              <p className="max-w-2xl text-ink/65">
                Review the work and the ID check, optionally call the artist,
                then decide. Approving makes their shop live; they can then add
                artworks.
              </p>
              <div className="mt-6 grid gap-6">
                {pending.length === 0 ? (
                  <p className="rounded-[0.75rem] bg-paper p-6 text-ink/60 ring-1 ring-ink/8">
                    No applications waiting. 🎨
                  </p>
                ) : (
                  pending.map((item) => (
                    <ApplicationReview
                      key={item.artistId}
                      item={item}
                      worldNames={worldNames}
                    />
                  ))
                )}
              </div>
            </section>

            {decided.length > 0 && (
              <section aria-labelledby="decided">
                <h2 id="decided" className="font-display text-2xl">
                  Recently decided
                </h2>
                <ul className="mt-4 divide-y divide-ink/10 rounded-[0.75rem] bg-paper ring-1 ring-ink/8">
                  {decided.map((d) => (
                    <li
                      key={d.artistId}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                    >
                      <span>
                        <span className="font-semibold">{d.name}</span>{" "}
                        <span className="text-sm text-ink/60">
                          /artists/{d.slug}
                        </span>
                      </span>
                      <span className="text-sm text-ink/65">
                        {LABEL[d.status] ?? d.status}
                        {d.decidedAt ? ` · ${fmt(d.decidedAt)}` : ""}
                        {d.filesDeleted ? " · ID files deleted" : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="idfiles">
              <h2 id="idfiles" className="font-display text-2xl">
                ID files
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-ink/65">
                CNIC and selfie files are deleted 30 days after a decision
                (approve or reject).
              </p>
              <div className="mt-4">
                {due.length > 0 ? (
                  <PurgeButton count={due.length} />
                ) : (
                  <p className="text-sm text-ink/60">
                    Nothing due for deletion.
                  </p>
                )}
              </div>
            </section>
          </div>
        );
      }}
    </AdminShell>
  );
}
