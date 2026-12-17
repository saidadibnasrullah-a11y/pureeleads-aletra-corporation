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
    kategori: "total-prospek" | "test-drive" | "spk" | "do" | "lost"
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
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              Periode Pemantauan
            </p>
            <p className="text-base font-bold text-foreground">
              {data.filter.periodLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2.5">
            <div className="inline-flex rounded-xl border border-border bg-muted/50 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("month");
                  applyFilter("month", month, dateFrom, dateTo);
                }}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition ${
                  mode === "month"
                    ? "bg-white text-teal-800 shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Per Bulan
              </button>
              <button
                type="button"
                onClick={() => setMode("range")}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition ${
                  mode === "range"
                    ? "bg-white text-teal-800 shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Rentang Tanggal
              </button>
            </div>

            {mode === "month" ? (
              <div className="flex items-end gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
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
                    className="w-44"
                  />
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyFilter("range", month, dateFrom, dateTo);
                }}
                className="flex flex-wrap items-end gap-2"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Dari
                  </label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-40"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Sampai
                  </label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-40"
                  />
                </div>
                <Button type="submit" size="default">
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
            ? "border-2 border-red-400 bg-red-50/70"
            : "border-emerald-200 bg-emerald-50/40"
        }
      >
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {data.overdueLeads.length > 0 ? (
                <AlertCircle className="h-5 w-5 text-red-600" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              )}
              <CardTitle className="text-base">
                {data.overdueLeads.length > 0
                  ? `Peringatan Respon > 1 Hari (${data.overdueLeads.length} Prospek Terlambat)`
                  : "Respon Tim Aman — Tidak Ada Prospek Terlambat"}
              </CardTitle>
            </div>
            <Badge variant={data.overdueLeads.length > 0 ? "danger" : "default"}>
              Live · Refresh 60 dtk
            </Badge>
          </div>
          <CardDescription>
            Prospek berstatus New Lead yang belum dihubungi melewati 1 hari (24 jam) sejak masuk.
          </CardDescription>
        </CardHeader>
        {data.overdueLeads.length > 0 && (
          <CardContent className="space-y-2">
            {data.overdueLeads.map((item) => (
              <Link
                key={item.id}
                href={`/prospek/${item.id}`}
                className="flex flex-col justify-between gap-2 rounded-xl border border-red-200 bg-white p-3 transition hover:border-red-400 sm:flex-row sm:items-center"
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
                  <Badge variant="danger" className="bg-red-600 text-white">
                    {formatOverdueLabel(item.created_at, nowMs)}
                  </Badge>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </Link>
            ))}
          </CardContent>
        )}
      </Card>

      {/* 5 Kartu Ringkasan (Dapat Diklik ke Halaman Detail Khusus) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Link
          href={buildSummaryHref("total-prospek")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
        >
          <Card className="h-full cursor-pointer transition-all hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md active:translate-y-0">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span className="text-xs font-medium">Total Prospek</span>
                <Users className="h-4 w-4 shrink-0 text-teal-600" />
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="text-3xl font-extrabold leading-none text-foreground">
                  {data.summary.totalLeads}
                </p>
                <ChevronRight className="h-4 w-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-600" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href={buildSummaryHref("test-drive")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <Card className="h-full cursor-pointer transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md active:translate-y-0">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span className="text-xs font-medium">Test Drive</span>
                <Car className="h-4 w-4 shrink-0 text-indigo-600" />
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="text-3xl font-extrabold leading-none text-foreground">
                  {data.summary.testDrive}
                </p>
                <ChevronRight className="h-4 w-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href={buildSummaryHref("spk")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <Card className="h-full cursor-pointer transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md active:translate-y-0">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span className="text-xs font-medium">SPK</span>
                <Flame className="h-4 w-4 shrink-0 text-emerald-600" />
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="text-3xl font-extrabold leading-none text-emerald-700">
                  {data.summary.spk}
                </p>
                <ChevronRight className="h-4 w-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href={buildSummaryHref("do")}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
        >
          <Card className="h-full cursor-pointer transition-all hover:-translate-y-0.5 hover:border-green-500 hover:shadow-md active:translate-y-0">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span className="text-xs font-medium">DO</span>
                <TrendingUp className="h-4 w-4 shrink-0 text-green-700" />
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="text-3xl font-extrabold leading-none text-green-700">
                  {data.summary.do}
                </p>
                <ChevronRight className="h-4 w-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-green-700" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href={buildSummaryHref("lost")}
          className="group col-span-2 block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 sm:col-span-1"
        >
          <Card className="h-full cursor-pointer transition-all hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-md active:translate-y-0">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span className="text-xs font-medium">Lost</span>
                <XCircle className="h-4 w-4 shrink-0 text-slate-500" />
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="text-3xl font-extrabold leading-none text-slate-700">
                  {data.summary.lost}
                </p>
                <ChevronRight className="h-4 w-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-600" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Pencapaian Tim vs Target Bulanan */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-teal-700">
              <Target className="h-5 w-5" />
              <CardTitle className="text-base">
                Pencapaian Tim vs Target ({data.teamTarget.monthLabel})
              </CardTitle>
            </div>
            <Link href="/target">
              <Button size="sm" variant="outline">
                Atur Target
              </Button>
            </Link>
          </div>
          <CardDescription>
            Realisasi DO dihitung dari prospek berstatus DO dengan tanggal serah terima pada bulan berjalan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">
                Target Utama DO:{" "}
                <strong>
                  {data.teamTarget.actualDo} / {data.teamTarget.targetDo} unit
                </strong>
              </span>
              <span className="font-bold text-teal-700">
                {data.teamTarget.pctDo}%
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-aletra-gradient transition-all"
                style={{ width: `${Math.min(100, data.teamTarget.pctDo)}%` }}
              />
            </div>
          </div>

          {data.teamTarget.targetSpk > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3.5 py-2.5 text-xs">
              <span className="text-muted-foreground">
                Target SPK Pendamping:
              </span>
              <span className="font-semibold text-foreground">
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
          <CardContent className="h-72">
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="stage"
                    height={52}
                    tick={{ fontSize: 11, fill: "#475569" }}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#475569" }}
                  />
                  <Tooltip />
                  <Bar dataKey="total" name="Jumlah" fill="#0d9488" radius={[6, 6, 0, 0]} />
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
          <CardContent className="h-72">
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
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#475569" }}
                  />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Prospek Masuk"
                    stroke="#0d9488"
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
          <CardContent className="h-72">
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#475569" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={112}
                    tick={{ fontSize: 11, fill: "#334155" }}
                  />
                  <Tooltip />
                  <Bar dataKey="total" name="Prospek" fill="#10b981" radius={[0, 6, 6, 0]} />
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
          <CardContent className="h-72">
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#475569" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={112}
                    tick={{ fontSize: 11, fill: "#334155" }}
                  />
                  <Tooltip />
                  <Bar dataKey="total" name="Lost" fill="#64748b" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
