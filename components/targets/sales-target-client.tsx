"use client";

import { CheckCircle2, Flame, Target, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StageBadge } from "@/components/leads/stage-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatWibDate } from "@/lib/utils/date";
import type { LeadStage } from "@/types/database";

export function SalesTargetClient({
  data,
}: {
  data: {
    range: { month: string; label: string };
    targetDo: number;
    targetSpk: number;
    actualDo: number;
    actualSpk: number;
    pctDo: number;
    pctSpk: number;
    totalLeadsMonth: number;
    doList: Array<{
      id: string;
      customer_name: string;
      do_date: string | null;
      car_model: { name: string } | null;
    }>;
    spkList: Array<{
      id: string;
      customer_name: string;
      spk_number: string | null;
      spk_date: string | null;
      stage: LeadStage;
    }>;
  };
}) {
  const router = useRouter();

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              Periode Target
            </p>
            <p className="text-lg font-bold text-foreground">
              {data.range.label}
            </p>
            <p className="text-xs text-muted-foreground">
              Prospek baru yang Anda catat bulan ini:{" "}
              <strong>{data.totalLeadsMonth} prospek</strong>
            </p>
          </div>
          <div className="w-full sm:w-auto">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Pilih Bulan
            </label>
            <Input
              type="month"
              value={data.range.month}
              onChange={(e) => {
                if (e.target.value) {
                  router.push(`/target-saya?month=${e.target.value}`);
                }
              }}
              className="w-full sm:w-44"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Target Utama DO */}
        <Card className="overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 text-teal-700">
              <Target className="h-5 w-5" />
              <CardTitle className="text-base">Target DO Bulan Ini</CardTitle>
            </div>
            <CardDescription>
              Dihitung dari prospek berstatus DO dengan tanggal serah terima di {data.range.label}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-green-700">
                {data.actualDo}{" "}
                <span className="text-base font-medium text-muted-foreground">
                  / {data.targetDo} unit
                </span>
              </span>
              <span className="text-xl font-bold text-teal-700">
                {data.pctDo}%
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-aletra-gradient transition-all"
                style={{ width: `${Math.min(100, data.pctDo)}%` }}
              />
            </div>
            {data.targetDo === 0 && (
              <p className="text-xs text-muted-foreground">
                Target DO bulan ini belum ditetapkan oleh Supervisor.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Target Pendamping SPK */}
        <Card className="overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-slate-800 via-teal-700 to-cyan-600" />
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 text-emerald-700">
              <Flame className="h-5 w-5" />
              <CardTitle className="text-base">Pencapaian SPK</CardTitle>
            </div>
            <CardDescription>
              Prospek yang sudah mencapai tahap SPK atau DO di {data.range.label}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-emerald-700">
                {data.actualSpk}{" "}
                <span className="text-base font-medium text-muted-foreground">
                  {data.targetSpk > 0 ? `/ ${data.targetSpk} unit` : "unit"}
                </span>
              </span>
              {data.targetSpk > 0 && (
                <span className="text-xl font-bold text-emerald-700">
                  {data.pctSpk}%
                </span>
              )}
            </div>
            {data.targetSpk > 0 && (
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.min(100, data.pctSpk)}%` }}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rincian DO & SPK Bulan Ini */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-green-700">
              <TrendingUp className="h-4 w-4" />
              <CardTitle className="text-base">Daftar DO ({data.doList.length})</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.doList.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada serah terima (DO) pada bulan ini.
              </p>
            ) : (
              data.doList.map((item) => (
                <Link
                  key={item.id}
                  href={`/prospek/${item.id}`}
                  className="flex items-center justify-between rounded-xl border border-border p-3 text-sm hover:bg-muted/40"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {item.customer_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.car_model?.name ?? "-"}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-green-700">
                    {item.do_date ? formatWibDate(item.do_date) : "-"}
                  </span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <CardTitle className="text-base">Daftar SPK ({data.spkList.length})</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.spkList.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada SPK pada bulan ini.
              </p>
            ) : (
              data.spkList.map((item) => (
                <Link
                  key={item.id}
                  href={`/prospek/${item.id}`}
                  className="flex items-center justify-between rounded-xl border border-border p-3 text-sm hover:bg-muted/40"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {item.customer_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.spk_number ?? "-"} ·{" "}
                      {item.spk_date ? formatWibDate(item.spk_date) : "-"}
                    </p>
                  </div>
                  <StageBadge stage={item.stage} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
