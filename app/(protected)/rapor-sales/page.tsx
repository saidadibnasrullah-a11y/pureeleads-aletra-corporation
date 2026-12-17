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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Rapor Kinerja Sales
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Bandingkan pencapaian target, kecepatan respon, keterlambatan, dan keaktifan antar Sales.
        </p>
      </div>

      <RaporListClient
        month={range.month}
        monthLabel={range.label}
        rows={rows}
      />
    </div>
  );
}
