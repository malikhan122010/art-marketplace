import { Suspense, type ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { requireAdmin } from "@/lib/auth";
import { getAdminOverview } from "@/lib/data/admin";
import { AdminNav } from "./AdminNav";

/*
  Frame for every admin page (Stage 9): checks the person is an admin (others
  get the login page or "not found"), then shows the tabs and the page.
  Everything personal is read inside <Suspense>, so the page frame itself
  can be served instantly.
*/
export function AdminShell({
  path,
  title,
  children,
}: {
  path: string;
  title: string;
  children: () => Promise<ReactNode>;
}) {
  return (
    <section className="bg-paper-deep min-h-[70vh] py-14 lg:py-20">
      <Container>
        <p className="text-eyebrow text-ink/60">Admin</p>
        <Suspense fallback={<p className="mt-6 text-ink/60">Loading…</p>}>
          <Guarded path={path} title={title}>
            {children}
          </Guarded>
        </Suspense>
      </Container>
    </section>
  );
}

async function Guarded({
  path,
  title,
  children,
}: {
  path: string;
  title: string;
  children: () => Promise<ReactNode>;
}) {
  await requireAdmin(path);
  const [overview, body] = await Promise.all([getAdminOverview(), children()]);
  return (
    <>
      <h1 className="text-display-lg mt-3">{title}</h1>
      <AdminNav
        counts={{
          applications: overview.pendingApplications,
          listings: overview.pendingListings,
          commission: overview.paymentsToCheck,
          problems: overview.disputedProblems,
          refusals: overview.refusalsToReview,
          boosts: overview.boostsToCheck,
        }}
      />
      <div className="mt-10">{body}</div>
    </>
  );
}
