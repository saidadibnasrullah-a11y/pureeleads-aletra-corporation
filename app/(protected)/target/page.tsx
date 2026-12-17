import { Target } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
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
      <PageHero
        icon={<Target className="h-5 w-5" />}
        title="Target Bulanan Sales"
        badge={range.label}
        description="Tetapkan target DO dan SPK untuk setiap Sales per bulan."
      />

      <SpvTargetsClient
        month={range.month}
        monthLabel={range.label}
        initialRows={rows}
      />
    </div>
  );
}
