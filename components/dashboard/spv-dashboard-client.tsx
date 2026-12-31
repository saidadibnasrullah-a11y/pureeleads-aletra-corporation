"use client";

import {
  AlertCircle,
  Calendar,
  Car,
  CheckCircle2,
  ChevronRight,
  Flame,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AutoRefresh } from "@/components/layout/auto-refresh";
import { useTheme } from "@/components/theme/theme-provider";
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
import { formatOverdueLabel } from "@/lib/utils/sla";
import type { OverdueLeadItem } from "@/lib/queries/monitoring";

interface DashboardProps {
  data: {
    filter: {
      mode: "month" | "range";
      month: string;
      dateFrom: string;
      dateTo: string;
      periodLabel: string;
    };
    summary: {
      totalLeads: number;
      totalProspek: number;
      testDrive: number;
      spk: number;
      do: number;
      lost: number;
    };
    teamTarget: {
      monthLabel: string;
      targetDo: number;
      actualDo: number;
      targetSpk: number;
      actualSpk: number;
      pctDo: number;
    };
    charts: {
      byStage: Array<{ stage: string; total: number }>;
      bySource: Array<{ name: string; total: number }>;
      trend: Array<{ label: string; total: number }>;
      lostReasons: Array<{ name: string; total: number }>;
    };
    overdueLeads: OverdueLeadItem[];
  };
}

export function SpvDashboardClient({ data }: DashboardProps) {
  const router = useRouter();
  const { theme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";
  const chartGridStroke = isDark
    ? "rgba(255, 255, 255, 0.06)"
    : "rgba(148, 163, 184, 0.22)";
  const chartTickFill = isDark ? "#94a3b8" : "#475569";
  const chartCategoryTickFill = isDark ? "#cbd5e1" : "#334155";
  const chartTooltipStyle = isDark
    ? {
        backgroundColor: "#0e1525",
        borderRadius: 12,
        border: "1px solid rgba(255, 255, 255, 0.09)",
        boxShadow: "0 16px 36px -8px rgba(0, 0, 0, 0.7)",
        color: "#f8fafc",
        fontSize: 12,
      }
    : {
        backgroundColor: "#ffffff",
        borderRadius: 12,
        border: "1px solid rgba(148, 163, 184, 0.25)",
        boxShadow: "0 12px 28px -8px rgba(15, 23, 42, 0.12)",
        color: "#0f172a",
        fontSize: 12,
      };
  const [mode, setMode] = useState<"month" | "range">(data.filter.mode);
  const [month, setMonth] = useState(data.filter.month);
  const [dateFrom, setDateFrom] = useState(data.filter.dateFrom);
  const [dateTo, setDateTo] = useState(data.filter.dateTo);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const applyFilter = (
    nextMode: "month" | "range",
    nextMonth: string,
    nextFrom: string,
    nextTo: string
  ) => {
    const params = new URLSearchParams();
    params.set("mode", nextMode);
    if (nextMode === "month") {
      params.set("month", nextMonth);
    } else {
      params.set("dateFrom", nextFrom);
      params.set("dateTo", nextTo);
    }
    router.push(`/dashboard?${params.toString()}`);
  };

  const buildSummaryHref = (
    kategori:
      | "total-leads"
      | "total-prospek"
      | "test-drive"
      | "spk"
      | "do"
      | "lost"
  ) => {
    const params = new URLSearchParams();
    params.set("mode", data.filter.mode);
    if (data.filter.mode === "month") {
      params.set("month", data.filter.month);
    } else {
      params.set("dateFrom", data.filter.dateFrom);
      params.set("dateTo", data.filter.dateTo);
    }
    return `/dashboard/ringkasan/${kategori}?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <AutoRefresh intervalMs={60_000} />

      {/* Filter Periode */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              Periode Pemantauan
            </p>
            <p className="text-base font-bold text-foreground">
              {data.filter.periodLabel}
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-end">
            <div className="grid w-full grid-cols-2 rounded-xl bg-slate-100/85 p-1 dark:bg-white/[0.06] sm:inline-flex sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  setMode("month");
                  applyFilter("month", month, dateFrom, dateTo);
                }}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition ${
                  mode === "month"
                    ? "bg-white text-teal-800 shadow-sm dark:bg-teal-500/20 dark:text-teal-200"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                Per Bulan
              </button>
              <button
                type="button"
                onClick={() => setMode("range")}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition ${
                  mode === "range"
                    ? "bg-white text-teal-800 shadow-sm dark:bg-teal-500/20 dark:text-teal-200"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                Rentang Tanggal
              </button>
            </div>

            {mode === "month" ? (
              <div className="w-full sm:w-auto">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Pilih Bulan
                </label>
                <Input
                  type="month"
                  value={month}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMonth(val);
                    if (val) applyFilter("month", val, dateFrom, dateTo);
                  }}
                  className="w-full sm:w-44"
                />
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyFilter("range", month, dateFrom, dateTo);
                }}
                className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-end"
              >
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Dari
                  </label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full sm:w-40"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Sampai
                  </label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full sm:w-40"
                  />
                </div>
                <Button
                  type="submit"
                  size="default"
                  className="col-span-2 w-full sm:w-auto"
                >
                  <Calendar className="h-4 w-4" />
                  Terapkan
                </Button>
              </form>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Panel Peringatan Real-Time "Terlambat" 1 Hari */}
      <Card
        className={
          data.overdueLeads.length > 0
            ? "border-rose-200/70 bg-rose-50/60 dark:border-rose-500/20 dark:bg-rose-500/[0.08]"
            : "border-emerald-200/60 bg-emerald-50/45 dark:border-emerald-500/15 dark:bg-emerald-500/[0.06]"
        }
      >
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div
                className={
                  data.overdueLeads.length > 0
                    ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300"
                    : "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100/90 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                }
              >
                {data.overdueLeads.length > 0 ? (
                  <AlertCircle className="h-4.5 w-4.5" />
                ) : (
                  <CheckCircle2 className="h-4.5 w-4.5" />
                )}
              </div>
              <div>
                <CardTitle className="text-sm sm:text-base">
                  {data.overdueLeads.length > 0
                    ? `Peringatan Respon > 1 Hari (${data.overdueLeads.length} Prospek Terlambat)`
                    : "Respon Tim Aman — Tidak Ada Prospek Terlambat"}
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs">
                  Prospek berstatus New Lead yang belum dihubungi melewati 1 hari (24 jam) sejak masuk.
                </CardDescription>
              </div>
            </div>
            <Badge variant={data.overdueLeads.length > 0 ? "danger" : "default"}>
              Live · Refresh 60 dtk
            </Badge>
          </div>
        </CardHeader>
        {data.overdueLeads.length > 0 && (
          <CardContent className="space-y-2">
            {data.overdueLeads.map((item) => (
              <Link
                key={item.id}
                href={`/prospek/${item.id}`}
                className="flex flex-col justify-between gap-2 rounded-xl bg-white/90 p-3 shadow-sm transition hover:bg-white dark:bg-slate-900/70 dark:hover:bg-slate-900 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">
                    {item.customer_name}{" "}
                    <span className="font-normal text-muted-foreground">
                      ({item.phone_normalized})
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Sales: <strong className="text-foreground">{item.owner_name}</strong>{" "}
                    · {item.car_model_name}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="danger" className="bg-rose-600 text-white dark:bg-rose-500 dark:text-white">
                    {formatOverdueLabel(item.created_at, nowMs)}
                  </Badge>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </Link>
            ))}
          </CardContent>
        )}
      </Card>

      {/* 6 Kartu Ringkasan (Bersih tanpa garis berlebih, Dapat Diklik) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-6">
        <Link
          href={buildSummaryHref("total-leads")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <Card className="h-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300/80 hover:shadow-lg hover:shadow-sky-500/10 active:translate-y-0 dark:hover:border-sky-400/30 dark:hover:bg-[#131d33]">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Total Leads
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100/90 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                  <Users className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold leading-none tracking-tight tabular-nums text-sky-700 dark:text-sky-300">
                {data.summary.totalLeads}
              </p>
              <div className="mt-3.5 flex items-center justify-between text-xs font-semibold text-sky-600/90 dark:text-sky-400/90">
                <span>Lihat rincian</span>
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href={buildSummaryHref("total-prospek")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
        >
          <Card className="h-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300/80 hover:shadow-lg hover:shadow-teal-500/10 active:translate-y-0 dark:hover:border-teal-400/30 dark:hover:bg-[#131d33]">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Total Prospek
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100/90 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                  <UserCheck className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold leading-none tracking-tight tabular-nums text-slate-900 dark:text-white">
                {data.summary.totalProspek}
              </p>
              <div className="mt-3.5 flex items-center justify-between text-xs font-semibold text-teal-600/90 dark:text-teal-400/90">
                <span>Lihat rincian</span>
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href={buildSummaryHref("test-drive")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <Card className="h-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300/80 hover:shadow-lg hover:shadow-indigo-500/10 active:translate-y-0 dark:hover:border-indigo-400/30 dark:hover:bg-[#131d33]">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Test Drive
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100/90 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Car className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold leading-none tracking-tight tabular-nums text-indigo-700 dark:text-indigo-300">
                {data.summary.testDrive}
              </p>
              <div className="mt-3.5 flex items-center justify-between text-xs font-semibold text-indigo-600/90 dark:text-indigo-400/90">
                <span>Lihat rincian</span>
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href={buildSummaryHref("spk")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <Card className="h-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300/80 hover:shadow-lg hover:shadow-emerald-500/10 active:translate-y-0 dark:hover:border-emerald-400/30 dark:hover:bg-[#131d33]">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  SPK
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100/90 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <Flame className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold leading-none tracking-tight tabular-nums text-emerald-700 dark:text-emerald-300">
                {data.summary.spk}
              </p>
              <div className="mt-3.5 flex items-center justify-between text-xs font-semibold text-emerald-600/90 dark:text-emerald-400/90">
                <span>Lihat rincian</span>
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href={buildSummaryHref("do")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
        >
          <Card className="h-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-green-300/80 hover:shadow-lg hover:shadow-green-500/10 active:translate-y-0 dark:hover:border-green-400/30 dark:hover:bg-[#131d33]">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  DO
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-green-100/90 text-green-700 dark:bg-green-500/15 dark:text-green-300">
                  <TrendingUp className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold leading-none tracking-tight tabular-nums text-green-700 dark:text-green-300">
                {data.summary.do}
              </p>
              <div className="mt-3.5 flex items-center justify-between text-xs font-semibold text-green-600/90 dark:text-green-400/90">
                <span>Lihat rincian</span>
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href={buildSummaryHref("lost")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <Card className="h-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-300/80 hover:shadow-lg hover:shadow-rose-500/10 active:translate-y-0 dark:hover:border-rose-400/30 dark:hover:bg-[#131d33]">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Lost
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-100/90 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  <XCircle className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold leading-none tracking-tight tabular-nums text-rose-700 dark:text-rose-300">
                {data.summary.lost}
              </p>
              <div className="mt-3.5 flex items-center justify-between text-xs font-semibold text-rose-600/90 dark:text-rose-400/90">
                <span>Lihat rincian</span>
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Pencapaian Tim vs Target Bulanan */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                <Target className="h-4 w-4" />
              </span>
              <div>
                <CardTitle className="text-base">
                  Pencapaian Tim vs Target ({data.teamTarget.monthLabel})
                </CardTitle>
                <CardDescription className="text-xs">
                  Realisasi DO dihitung dari prospek berstatus DO dengan tanggal serah terima pada bulan berjalan.
                </CardDescription>
              </div>
            </div>
            <Link href="/target">
              <Button size="sm" variant="outline">
                Atur Target
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-600 dark:text-slate-400">
                Target Utama DO:{" "}
                <strong className="font-bold tabular-nums text-slate-900 dark:text-white">
                  {data.teamTarget.actualDo} / {data.teamTarget.targetDo} unit
                </strong>
              </span>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                {data.teamTarget.pctDo}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
              <div
                className="h-full rounded-full bg-aletra-gradient transition-all duration-500"
                style={{ width: `${Math.min(100, data.teamTarget.pctDo)}%` }}
              />
            </div>
          </div>

          {data.teamTarget.targetSpk > 0 && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/80 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-500">
                Target SPK Pendamping
              </span>
              <span className="font-bold tabular-nums text-slate-900">
                {data.teamTarget.actualSpk} / {data.teamTarget.targetSpk} unit
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4 Grafik Recharts */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* 1. Corong per Tahap */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Corong Prospek per Tahap</CardTitle>
            <CardDescription>
              Sebaran prospek masuk pada periode {data.filter.periodLabel}.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-60 sm:h-72">
            {data.summary.totalLeads === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Belum ada prospek pada periode ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.charts.byStage}
                  margin={{ top: 8, right: 12, left: -16, bottom: 28 }}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={chartGridStroke} />
                  <XAxis
                    dataKey="stage"
                    height={52}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: chartTickFill, fontWeight: 500 }}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: chartTickFill, fontWeight: 500 }}
                  />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.04)" }} />
                  <Bar dataKey="total" name="Jumlah" fill={isDark ? "#14b8a6" : "#0d9488"} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 2. Tren Harian / Mingguan */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tren Prospek Masuk</CardTitle>
            <CardDescription>
              Jumlah prospek baru berdasarkan tanggal masuk (WIB).
            </CardDescription>
          </CardHeader>
          <CardContent className="h-60 sm:h-72">
            {data.summary.totalLeads === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Belum ada data tren pada periode ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.charts.trend}
                  margin={{ top: 8, right: 12, left: -16, bottom: 8 }}
                >
                  <defs>
                    <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.42} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.06} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={chartGridStroke} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: chartTickFill, fontWeight: 500 }} />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: chartTickFill, fontWeight: 500 }}
                  />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Prospek Masuk"
                    stroke={isDark ? "#34d399" : "#059669"}
                    strokeWidth={2.5}
                    fill="url(#trendGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 3. Prospek per Sumber */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Prospek per Sumber</CardTitle>
            <CardDescription>
              Kontribusi masing-masing saluran prospek.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-60 sm:h-72">
            {data.charts.bySource.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Belum ada data sumber pada periode ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.charts.bySource}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 16, bottom: 8 }}
                >
                  <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke={chartGridStroke} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: chartTickFill, fontWeight: 500 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={112}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: chartCategoryTickFill, fontWeight: 500 }}
                  />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.04)" }} />
                  <Bar dataKey="total" name="Prospek" fill={isDark ? "#22d3ee" : "#0891b2"} radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 4. Alasan Lost */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Alasan Lost</CardTitle>
            <CardDescription>
              Penyebab prospek gagal closing pada periode terpilih.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-60 sm:h-72">
            {data.charts.lostReasons.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Belum ada prospek berstatus Lost pada periode ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.charts.lostReasons}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 16, bottom: 8 }}
                >
                  <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke={chartGridStroke} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: chartTickFill, fontWeight: 500 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={112}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: chartCategoryTickFill, fontWeight: 500 }}
                  />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.04)" }} />
                  <Bar dataKey="total" name="Lost" fill={isDark ? "#fb7185" : "#e11d48"} radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
