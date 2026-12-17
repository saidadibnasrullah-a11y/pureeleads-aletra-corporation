import { Award } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import { RaporListClient } from "@/components/rapor/rapor-list-client";
import { MANAGER_ROLES } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { getRaporSalesData } from "@/lib/queries/monitoring";

export default async function RaporSalesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  await requireProfile(MANAGER_ROLES);
  const { month } = await searchParams;
  const { range, rows } = await getRaporSalesData(month);

  return (
    <div className="space-y-5">
      <PageHero
        icon={<Award className="h-5 w-5" />}
        title="Rapor Kinerja Sales"
        badge={range.label}
        description="Bandingkan pencapaian target, kecepatan respon, keterlambatan, dan keaktifan antar Sales."
      />

      <RaporListClient
        month={range.month}
        monthLabel={range.label}
        rows={rows}
      />
    </div>
  );
}
