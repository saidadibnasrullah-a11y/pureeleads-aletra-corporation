import { ArrowLeft, Award, Clock, Flame, Layers, Target } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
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
      <div>
        <Link
          href={`/rapor-sales?month=${range.month}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Perbandingan Sales
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Rapor: {sales.fullName}
          </h1>
          <Badge>{range.label}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          @{sales.username} · {getProfileRoleLabel("sales", sales.jobTitle)}
        </p>
      </div>

      {/* Ringkasan Metrik Utama */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Capaian DO</span>
              <Target className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-green-700">
              {sales.doMonthCount} / {sales.targetDo}
            </p>
            <p className="text-xs font-semibold text-teal-700">
              {sales.doAchievementPct}% dari target
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>SPK &amp; Lost</span>
              <Flame className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-foreground">
              {sales.spkMonthCount} SPK
            </p>
            <p className="text-xs text-muted-foreground">
              Lost: {sales.stageCounts.lost} prospek
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Respon &amp; Telat</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-foreground">
              {sales.avgResponseMinutes !== null
                ? `${sales.avgResponseMinutes} mnt`
                : "-"}
            </p>
            <p
              className={`text-xs font-semibold ${
                sales.lateCount > 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              Terlambat: {sales.lateCount} prospek
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Keaktifan</span>
              <Award className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-foreground">
              {sales.stageUpdateCount}x
            </p>
            <p className="text-xs text-muted-foreground">
              Update tahap · {sales.followupScheduledCount} jadwal FU
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Rincian 8 Tahapan */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-teal-700">
              <Layers className="h-4 w-4" />
              <CardTitle className="text-base">
                Prospek per Tahap ({sales.totalLeads} Prospek Masuk)
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {LEAD_STAGES.map((st) => {
              const count = sales.stageCounts[st];
              const pct =
                sales.totalLeads > 0
                  ? Math.round((count / sales.totalLeads) * 100)
                  : 0;
              return (
                <div key={st} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {LEAD_STAGE_META[st].label}
                    </span>
                    <span className="font-semibold text-foreground">
                      {count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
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
        <Card>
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
                    className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-sm"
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
