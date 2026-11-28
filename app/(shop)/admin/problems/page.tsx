import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { IssuePanel } from "@/components/issues/IssuePanel";
import { getAdminIssues, OPEN_ISSUE } from "@/lib/data/issues";

export const metadata: Metadata = {
  title: "Problems · Admin",
  robots: { index: false },
};

/*
  PROBLEMS (Stage 11d, D10): reports of damaged / not-as-described pieces.
  Disputes (artist disagrees) need a decision; you can also step in early.
*/
export default function AdminProblemsPage() {
  return (
    <AdminShell path="/admin/problems" title="Problems">
      {async () => {
        const all = await getAdminIssues();
        const open = all.filter((i) => OPEN_ISSUE.includes(i.status));
        const closed = all.filter((i) => !OPEN_ISSUE.includes(i.status));
        return (
          <>
            <p className="mb-6 max-w-2xl text-ink/65">
              Buyers can report a piece within 3 days of delivery if it arrived damaged or isn&rsquo;t as described. If the
              artist disagrees, you decide: refund after the piece is returned, or no refund.
            </p>
            {open.length ? (
              <div className="grid gap-4">
                {open.map((i) => (
                  <IssuePanel key={i.id} issue={i} role="admin" />
                ))}
              </div>
            ) : (
              <p className="rounded-[0.75rem] bg-paper px-5 py-8 text-center text-ink/60 ring-1 ring-ink/8">No open problem reports.</p>
            )}
            {closed.length > 0 && (
              <>
                <h2 className="mt-10 mb-4 font-display text-2xl">Closed</h2>
                <div className="grid gap-4">
                  {closed.slice(0, 30).map((i) => (
                    <IssuePanel key={i.id} issue={i} role="admin" />
                  ))}
                </div>
              </>
            )}
          </>
        );
      }}
    </AdminShell>
  );
}
