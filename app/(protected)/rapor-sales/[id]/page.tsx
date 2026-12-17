import { Award, Clock, Flame, Layers, Target } from "lucide-react";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/layout/page-hero";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getProfileRoleLabel, MANAGER_ROLES } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { getRaporSalesData } from "@/lib/queries/monitoring";
import { LEAD_STAGES } from "@/lib/validators/leads";
import { LEAD_STAGE_META } from "@/types/database";

export default async function RaporSalesDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  await requireProfile(MANAGER_ROLES);
  const { id } = await params;
  const { month } = await searchParams;

  const { range, rows } = await getRaporSalesData(month);
  const sales = rows.find((r) => r.salesId === id);

  if (!sales) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <PageHero
        backHref={`/rapor-sales?month=${range.month}`}
        backLabel="Kembali ke Perbandingan Sales"
        icon={<Award className="h-5 w-5" />}
        title={`Rapor: ${sales.fullName}`}
        badge={range.label}
        description={`@${sales.username} · ${getProfileRoleLabel("sales", sales.jobTitle)}`}
      />

      {/* Ringkasan Metrik Utama */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">Capaian DO</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                <Target className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tabular-nums text-green-700">
              {sales.doMonthCount} / {sales.targetDo}
            </p>
            <p className="mt-1 text-xs font-semibold text-teal-700">
              {sales.doAchievementPct}% dari target
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">SPK &amp; Lost</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                <Flame className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tabular-nums text-foreground">
              {sales.spkMonthCount} SPK
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Lost: {sales.stageCounts.lost} prospek
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">Respon &amp; Telat</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-100">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tabular-nums text-foreground">
              {sales.avgResponseMinutes !== null
                ? `${sales.avgResponseMinutes} mnt`
                : "-"}
            </p>
            <p
              className={`mt-1 text-xs font-semibold ${
                sales.lateCount > 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              Terlambat: {sales.lateCount} prospek
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">Keaktifan</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <Award className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tabular-nums text-foreground">
              {sales.stageUpdateCount}x
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Update tahap · {sales.followupScheduledCount} jadwal FU
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Rincian 8 Tahapan */}
        <Card className="overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
          <CardHeader>
            <div className="flex items-center gap-2.5 text-teal-700">
              <Layers className="h-4 w-4" />
              <CardTitle className="text-base">
                Prospek per Tahap ({sales.totalLeads} Prospek Masuk)
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {LEAD_STAGES.map((st) => {
              const count = sales.stageCounts[st];
              const pct =
                sales.totalLeads > 0
                  ? Math.round((count / sales.totalLeads) * 100)
                  : 0;
              return (
                <div key={st} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">
                      {LEAD_STAGE_META[st].label}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      {count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-aletra-gradient"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Rincian Sumber Prospek */}
        <Card className="overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-slate-800 via-teal-700 to-cyan-600" />
          <CardHeader>
            <CardTitle className="text-base">
              Rincian Sumber Prospek Dipegang
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sales.sourceBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada prospek masuk pada bulan ini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sales.sourceBreakdown.map((src) => (
                  <div
                    key={src.name}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-medium text-foreground">
                      {src.name}
                    </span>
                    <Badge variant="outline">{src.count} prospek</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
