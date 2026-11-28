import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { CommissionForm } from "@/components/admin/CommissionForm";
import { getAdminOverview } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Settings · Admin",
  robots: { index: false },
};

/* SETTINGS (Stage 9): commission rate. COD rules and deposits join in Stage 10. */
export default function AdminSettingsPage() {
  return (
    <AdminShell path="/admin/settings" title="Settings">
      {async () => {
        const o = await getAdminOverview();
        return (
          <div className="grid gap-6">
            <CommissionForm currentRate={o.commissionRate} />
            <p className="max-w-xl text-sm text-ink/55">
              Cash on Delivery rules and custom-order deposits will appear here
              with checkout (Stage 10).
            </p>
          </div>
        );
      }}
    </AdminShell>
  );
}
