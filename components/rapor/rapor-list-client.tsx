"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getProfileRoleLabel } from "@/lib/auth/roles";
import type { SalesRaporRow } from "@/lib/queries/monitoring";

export function RaporListClient({
  month,
  monthLabel,
  rows,
}: {
  month: string;
  monthLabel: string;
  rows: SalesRaporRow[];
}) {
  const router = useRouter();

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              Bulan Rapor
            </p>
            <p className="text-lg font-bold text-foreground">{monthLabel}</p>
          </div>
          <div className="w-full sm:w-auto">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Pilih Bulan
            </label>
            <Input
              type="month"
              value={month}
              onChange={(e) => {
                if (e.target.value) {
                  router.push(`/rapor-sales?month=${e.target.value}`);
                }
              }}
              className="w-full sm:w-44"
            />
          </div>
        </CardContent>
      </Card>

      {rows.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Belum ada data Sales untuk bulan ini.
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Kartu Mobile */}
          <div className="space-y-3 md:hidden">
            {rows.map((r) => (
              <Card key={r.salesId}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-foreground">{r.fullName}</p>
                      <p className="text-xs text-muted-foreground">
                        @{r.username} · {getProfileRoleLabel("sales", r.jobTitle)}
                      </p>
                    </div>
                    <Badge>{r.doAchievementPct}% Target DO</Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-2.5 text-center text-xs">
                    <div>
                      <span className="text-muted-foreground">Prospek</span>
                      <p className="font-bold text-foreground">{r.totalLeads}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">SPK / DO</span>
                      <p className="font-bold text-emerald-700">
                        {r.spkMonthCount} / {r.doMonthCount}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Terlambat</span>
                      <p
                        className={`font-bold ${
                          r.lateCount > 0 ? "text-red-600" : "text-foreground"
                        }`}
                      >
                        {r.lateCount}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Respon rata-rata:{" "}
                      <strong className="text-foreground">
                        {r.avgResponseMinutes !== null
                          ? `${r.avgResponseMinutes} mnt`
                          : "-"}
                      </strong>
                    </span>
                    <span>
                      Update tahap:{" "}
                      <strong className="text-foreground">
                        {r.stageUpdateCount}x
                      </strong>
                    </span>
                  </div>

                  <Link
                    href={`/rapor-sales/${r.salesId}?month=${month}`}
                    className="block"
                  >
                    <Button variant="outline" className="w-full">
                      Lihat Rapor Detail
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Tabel Perbandingan Laptop */}
          <Card className="hidden overflow-hidden md:block">
            <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Sales</th>
                    <th className="px-4 py-3 text-right">Prospek</th>
                    <th className="px-4 py-3 text-right">Test Drive</th>
                    <th className="px-4 py-3 text-right">SPK</th>
                    <th className="px-4 py-3 text-right">DO / Target</th>
                    <th className="px-4 py-3 text-right">Lost</th>
                    <th className="px-4 py-3 text-right">Rata² Respon</th>
                    <th className="px-4 py-3 text-right">Terlambat</th>
                    <th className="px-4 py-3 text-right">Keaktifan</th>
                    <th className="px-4 py-3 text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {rows.map((r) => (
                    <tr key={r.salesId} className="transition-colors hover:bg-teal-50/30">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground">
                          {r.fullName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          @{r.username} · {getProfileRoleLabel("sales", r.jobTitle)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {r.totalLeads}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.stageCounts.test_drive}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                        {r.spkMonthCount}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-bold text-green-700">
                          {r.doMonthCount}
                        </span>{" "}
                        <span className="text-xs text-muted-foreground">
                          / {r.targetDo} ({r.doAchievementPct}%)
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {r.stageCounts.lost}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.avgResponseMinutes !== null
                          ? `${r.avgResponseMinutes} mnt`
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.lateCount > 0 ? (
                          <Badge variant="danger">{r.lateCount}</Badge>
                        ) : (
                          <span>0</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                        {r.stageUpdateCount} update · {r.followupScheduledCount} FU
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/rapor-sales/${r.salesId}?month=${month}`}>
                          <Button size="sm" variant="outline">
                            Detail
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
