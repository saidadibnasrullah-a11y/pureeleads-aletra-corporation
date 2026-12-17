import { SpvDashboardClient } from "@/components/dashboard/spv-dashboard-client";
import { MANAGER_ROLES } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import {
  getSpvDashboardData,
  type DashboardFilterInput,
} from "@/lib/queries/monitoring";

export default async function DashboardSpvPage({
  searchParams,
}: {
  searchParams: Promise<DashboardFilterInput>;
}) {
  await requireProfile(MANAGER_ROLES);
  const filters = await searchParams;
  const data = await getSpvDashboardData(filters);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Dashboard Cabang
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pemantauan real-time corong prospek, pencapaian target, dan kedisiplinan respon tim.
        </p>
      </div>

      <SpvDashboardClient data={data} />
    </div>
  );
}
