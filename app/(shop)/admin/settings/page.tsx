import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { CodLimitForm, PaymentDetailsForm } from "@/components/admin/CodSettingsForms";
import { CommissionForm } from "@/components/admin/CommissionForm";
import { BoostSettingsForm } from "@/components/admin/BoostsReview";
import { toLocalPhone } from "@/components/shop/OrderBits";
import { getAdminOverview } from "@/lib/data/admin";
import { getPaymentDetails } from "@/lib/data/commission";

export const metadata: Metadata = {
  title: "Settings · Admin",
  robots: { index: false },
};

/* SETTINGS: commission rate (Stage 9), boost price and length (D75), Cash on Delivery limit and payment details (Stage 10d). */
export default function AdminSettingsPage() {
  return (
    <AdminShell path="/admin/settings" title="Settings">
      {async () => {
        const [o, pay] = await Promise.all([getAdminOverview(), getPaymentDetails()]);
        return (
          <div className="grid gap-6">
            <CommissionForm currentRate={o.commissionRate} />
            <BoostSettingsForm price={o.boostPricePKR} days={o.boostDays} />
            <CodLimitForm current={o.codMaxPKR} />
            <PaymentDetailsForm
              initial={{
                easypaisaNumber: pay.easypaisaNumber ? toLocalPhone(pay.easypaisaNumber) : "",
                easypaisaName: pay.easypaisaName ?? "",
                linkUrl: pay.linkUrl ?? "",
                linkLabel: pay.linkLabel ?? "",
              }}
            />
          </div>
        );
      }}
    </AdminShell>
  );
}
