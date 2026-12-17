import { LayoutDashboard, Plus } from "lucide-react";
import Link from "next/link";
import { SpvDashboardClient } from "@/components/dashboard/spv-dashboard-client";
import { PageHero } from "@/components/layout/page-hero";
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
      <PageHero
        icon={<LayoutDashboard className="h-5 w-5" />}
        title="Dashboard Cabang"
        badge={data.filter.periodLabel}
        description="Pemantauan real-time corong prospek, pencapaian target, dan kedisiplinan respon tim."
        actions={
          <Link
            href="/prospek/baru"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/20 bg-white/15 px-4 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
          >
            <Plus className="h-4 w-4" />
            Tambah Prospek
          </Link>
        }
      />

      <SpvDashboardClient data={data} />
    </div>
  );
}
