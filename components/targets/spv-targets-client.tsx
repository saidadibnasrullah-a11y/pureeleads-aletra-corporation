"use client";

import { Loader2, Save, Target } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveMonthlyTargetsAction } from "@/app/actions/targets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getProfileRoleLabel } from "@/lib/auth/roles";

interface TargetRow {
  salesId: string;
  fullName: string;
  username: string;
  jobTitle?: string | null;
  isActive: boolean;
  targetDo: number;
  targetSpk: number;
  actualDo: number;
  actualSpk: number;
  pctDo: number;
}

export function SpvTargetsClient({
  month,
  monthLabel,
  initialRows,
}: {
  month: string;
  monthLabel: string;
  initialRows: TargetRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [values, setValues] = useState<
    Record<string, { targetDo: number; targetSpk: number }>
  >(() =>
    Object.fromEntries(
      initialRows.map((r) => [
        r.salesId,
        { targetDo: r.targetDo, targetSpk: r.targetSpk },
      ])
    )
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const items = initialRows.map((r) => ({
        salesId: r.salesId,
        targetDo: values[r.salesId]?.targetDo ?? 0,
        targetSpk: values[r.salesId]?.targetSpk ?? 0,
      }));
      const res = await saveMonthlyTargetsAction({ month, items });
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const totalTargetDo = initialRows.reduce(
    (sum, r) => sum + (values[r.salesId]?.targetDo ?? 0),
    0
  );
  const totalActualDo = initialRows.reduce((sum, r) => sum + r.actualDo, 0);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              Bulan Target
            </p>
            <p className="text-lg font-bold text-foreground">{monthLabel}</p>
            <p className="text-xs text-muted-foreground">
              Total Target Tim: <strong>{totalTargetDo} DO</strong> · Realisasi:{" "}
              <strong>{totalActualDo} DO</strong>
            </p>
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
                  router.push(`/target?month=${e.target.value}`);
                }
              }}
              className="w-full sm:w-44"
            />
          </div>
        </CardContent>
      </Card>

      {initialRows.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Belum ada akun Sales aktif. Tambahkan akun Sales di menu Tim Sales terlebih dahulu.
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          {/* Kartu Mobile */}
          <div className="space-y-3 md:hidden">
            {initialRows.map((row) => {
              const cur = values[row.salesId] ?? { targetDo: 0, targetSpk: 0 };
              return (
                <Card key={row.salesId}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">
                          {row.fullName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          @{row.username} · {getProfileRoleLabel("sales", row.jobTitle)}
                        </p>
                      </div>
                      <Badge>
                        {row.actualDo} / {cur.targetDo} DO ({row.pctDo}%)
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Target DO *
                        </label>
                        <Input
                          type="number"
                          min={0}
                          max={999}
                          value={cur.targetDo}
                          onChange={(e) =>
                            setValues((prev) => ({
                              ...prev,
                              [row.salesId]: {
                                ...cur,
                                targetDo: Math.max(0, Number(e.target.value) || 0),
                              },
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Target SPK (Opsional)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          max={999}
                          value={cur.targetSpk}
                          onChange={(e) =>
                            setValues((prev) => ({
                              ...prev,
                              [row.salesId]: {
                                ...cur,
                                targetSpk: Math.max(0, Number(e.target.value) || 0),
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Tabel Laptop */}
          <Card className="hidden overflow-hidden md:block">
            <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
            <CardHeader className="border-b border-slate-200/70 pb-3">
              <div className="flex items-center gap-2 text-teal-700">
                <Target className="h-5 w-5" />
                <CardTitle className="text-base">Daftar Target per Sales</CardTitle>
              </div>
              <CardDescription>
                Target DO menjadi acuan utama pencapaian bulanan.
              </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Sales</th>
                    <th className="px-4 py-3">Target DO</th>
                    <th className="px-4 py-3">Realisasi DO</th>
                    <th className="px-4 py-3">Target SPK (Opsional)</th>
                    <th className="px-4 py-3">Realisasi SPK</th>
                    <th className="px-4 py-3 text-right">Capaian DO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-white">
                  {initialRows.map((row) => {
                    const cur = values[row.salesId] ?? {
                      targetDo: 0,
                      targetSpk: 0,
                    };
                    return (
                      <tr key={row.salesId}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-foreground">
                            {row.fullName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            @{row.username} · {getProfileRoleLabel("sales", row.jobTitle)}
                            {!row.isActive && " · Nonaktif"}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            type="number"
                            min={0}
                            max={999}
                            value={cur.targetDo}
                            onChange={(e) =>
                              setValues((prev) => ({
                                ...prev,
                                [row.salesId]: {
                                  ...cur,
                                  targetDo: Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  ),
                                },
                              }))
                            }
                            className="w-28"
                          />
                        </td>
                        <td className="px-4 py-3 font-semibold text-green-700">
                          {row.actualDo} unit
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            type="number"
                            min={0}
                            max={999}
                            value={cur.targetSpk}
                            onChange={(e) =>
                              setValues((prev) => ({
                                ...prev,
                                [row.salesId]: {
                                  ...cur,
                                  targetSpk: Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  ),
                                },
                              }))
                            }
                            className="w-28"
                          />
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {row.actualSpk} unit
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Badge>{row.pctDo}%</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex justify-end">
            <Button
              type="submit"
              size="lg"
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan Target...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Simpan Semua Target
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
