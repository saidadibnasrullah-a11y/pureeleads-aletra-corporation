import { notFound } from "next/navigation";
import { DashboardSummaryDetailClient } from "@/components/dashboard/dashboard-summary-detail-client";
import { MANAGER_ROLES } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import {
  DASHBOARD_SUMMARY_CATEGORY_STAGE,
  getDashboardSummaryCategoryData,
  type DashboardFilterInput,
  type DashboardSummaryCategory,
} from "@/lib/queries/monitoring";

function isValidCategory(value: string): value is DashboardSummaryCategory {
  return value in DASHBOARD_SUMMARY_CATEGORY_STAGE;
}

export default async function DashboardSummaryCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ kategori: string }>;
  searchParams: Promise<DashboardFilterInput>;
}) {
  await requireProfile(MANAGER_ROLES);

  const { kategori } = await params;
  if (!isValidCategory(kategori)) {
    notFound();
  }

  const filters = await searchParams;
  const data = await getDashboardSummaryCategoryData(kategori, filters);

  return (
    <DashboardSummaryDetailClient
      category={kategori}
      filter={data.filter}
      leads={data.leads}
      salesBreakdown={data.salesBreakdown}
      modelBreakdown={data.modelBreakdown}
    />
  );
}
