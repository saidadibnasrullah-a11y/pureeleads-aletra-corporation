import { FileSpreadsheet } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import { LaporanClient } from "@/components/laporan/laporan-client";
import { MANAGER_ROLES } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import {
  fetchExportRows,
  type ExportPeriodType,
} from "@/lib/export/leads-export";
import { getTodayWibIso } from "@/lib/utils/date";
import { getCurrentWibMonth } from "@/lib/utils/sla";

const VALID_PERIODS: ExportPeriodType[] = [
  "daily",
  "weekly",
  "monthly",
  "all",
  "range",
];

export default async function LaporanPage({
  searchParams,
}: {
  searchParams: Promise<{
    period?: string;
    month?: string;
    dateFrom?: string;
    dateTo?: string;
  }>;
}) {
  await requireProfile(MANAGER_ROLES);
  const sp = await searchParams;

  const period: ExportPeriodType =
    sp.period && VALID_PERIODS.includes(sp.period as ExportPeriodType)
      ? (sp.period as ExportPeriodType)
      : "monthly";
  const month =
    sp.month && /^\d{4}-\d{2}$/.test(sp.month)
      ? sp.month
      : getCurrentWibMonth();
  const today = getTodayWibIso();
  const dateFrom = sp.dateFrom || today;
  const dateTo = sp.dateTo || today;

  const preview = await fetchExportRows({
    period,
    month,
    dateFrom,
    dateTo,
  });

  return (
    <div className="space-y-5">
      <PageHero
        icon={<FileSpreadsheet className="h-5 w-5" />}
        title="Unduh Laporan"
        badge={`${preview.rows.length} Baris`}
        description="Ekspor laporan prospek dan respon Sales dalam format Excel (.xlsx) atau CSV."
      />

      <LaporanClient
        period={period}
        month={month}
        dateFrom={dateFrom}
        dateTo={dateTo}
        periodLabel={preview.label}
        rowCount={preview.rows.length}
      />
    </div>
  );
}
