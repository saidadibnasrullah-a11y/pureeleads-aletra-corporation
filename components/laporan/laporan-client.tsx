"use client";

import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ExportPeriodType } from "@/lib/export/leads-export";

const PERIOD_OPTIONS: Array<{ value: ExportPeriodType; label: string }> = [
  { value: "daily", label: "Harian (Hari Ini)" },
  { value: "weekly", label: "Mingguan (7 Hari)" },
  { value: "monthly", label: "Bulanan" },
  { value: "all", label: "Seluruhnya" },
  { value: "range", label: "Rentang Tanggal" },
];

export function LaporanClient({
  period,
  month,
  dateFrom,
  dateTo,
  periodLabel,
  rowCount,
}: {
  period: ExportPeriodType;
  month: string;
  dateFrom: string;
  dateTo: string;
  periodLabel: string;
  rowCount: number;
}) {
  const router = useRouter();
  const [selectedPeriod, setSelectedPeriod] = useState<ExportPeriodType>(period);
  const [selectedMonth, setSelectedMonth] = useState(month);
  const [fromDate, setFromDate] = useState(dateFrom);
  const [toDate, setToDate] = useState(dateTo);

  const buildQuery = (
    p: ExportPeriodType,
    m: string,
    df: string,
    dt: string,
    format?: "csv" | "xlsx"
  ) => {
    const qs = new URLSearchParams();
    qs.set("period", p);
    if (p === "monthly") qs.set("month", m);
    if (p === "range") {
      qs.set("dateFrom", df);
      qs.set("dateTo", dt);
    }
    if (format) qs.set("format", format);
    return qs.toString();
  };

  const syncPreview = (
    p: ExportPeriodType,
    m: string,
    df: string,
    dt: string
  ) => {
    router.push(`/laporan?${buildQuery(p, m, df, dt)}`);
  };

  const xlsxUrl = `/api/export?${buildQuery(
    selectedPeriod,
    selectedMonth,
    fromDate,
    toDate,
    "xlsx"
  )}`;
  const csvUrl = `/api/export?${buildQuery(
    selectedPeriod,
    selectedMonth,
    fromDate,
    toDate,
    "csv"
  )}`;

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pilih Periode Laporan</CardTitle>
          <CardDescription>
            Semua kolom penting (termasuk waktu respon, nomor HP &amp; SPK dalam format teks) dibuat langsung oleh server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setSelectedPeriod(opt.value);
                  syncPreview(opt.value, selectedMonth, fromDate, toDate);
                }}
                className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                  opt.value === "range" ? "col-span-2 sm:col-span-1" : ""
                } ${
                  selectedPeriod === opt.value
                    ? "border-teal-600 bg-aletra-gradient text-white shadow-sm"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {selectedPeriod === "monthly" && (
            <div className="w-full space-y-1.5 sm:max-w-xs">
              <Label htmlFor="reportMonth">Pilih Bulan</Label>
              <Input
                id="reportMonth"
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedMonth(val);
                  if (val) syncPreview("monthly", val, fromDate, toDate);
                }}
              />
            </div>
          )}

          {selectedPeriod === "range" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                syncPreview("range", selectedMonth, fromDate, toDate);
              }}
              className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-end"
            >
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="reportFrom">Dari Tanggal</Label>
                <Input
                  id="reportFrom"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="reportTo">Sampai Tanggal</Label>
                <Input
                  id="reportTo"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                className="col-span-2 w-full sm:w-auto"
              >
                Perbarui Pratinjau
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-teal-200/80 bg-gradient-to-br from-teal-50/60 via-white to-emerald-50/50">
        <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              Siap Diunduh · {periodLabel}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-foreground">
              {rowCount} baris prospek
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Nomor HP dan nomor SPK dijaga sebagai teks agar tidak berubah menjadi notasi ilmiah di Excel.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <a href={xlsxUrl} download>
              <Button size="lg" className="w-full sm:w-auto">
                <FileSpreadsheet className="h-4 w-4" />
                Unduh Excel (.xlsx)
              </Button>
            </a>
            <a href={csvUrl} download>
              <Button size="lg" variant="outline" className="w-full bg-white sm:w-auto">
                <FileText className="h-4 w-4" />
                Unduh CSV (.csv)
              </Button>
            </a>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 text-teal-700">
            <Download className="h-4 w-4" />
            <CardTitle className="text-base">Kolom yang Disertakan</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Tanggal Masuk (WIB), Nama Pelanggan, Nomor HP, Sumber Prospek, Tipe Mobil, Sales, Tahap, Tanggal Test Drive, Nomor SPK, Tanggal SPK, Tanggal DO, Alasan Lost, dan Waktu Respon (Menit).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
