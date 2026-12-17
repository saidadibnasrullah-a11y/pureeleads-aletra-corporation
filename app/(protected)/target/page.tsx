import { SpvTargetsClient } from "@/components/targets/spv-targets-client";
import { MANAGER_ROLES } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { getMonthlyTargetsData } from "@/lib/queries/monitoring";

export default async function TargetSpvPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  await requireProfile(MANAGER_ROLES);
  const { month } = await searchParams;
  const { range, rows } = await getMonthlyTargetsData(month);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Target Bulanan Sales
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tetapkan target DO (dan SPK opsional) untuk setiap Sales per bulan.
        </p>
      </div>

      <SpvTargetsClient
        month={range.month}
        monthLabel={range.label}
        initialRows={rows}
      />
    </div>
  );
}
