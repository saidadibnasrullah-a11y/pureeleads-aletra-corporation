"use client";

import {
  ArrowLeft,
  Calendar,
  Car,
  ChevronRight,
  FileCheck2,
  Flame,
  MessageCircle,
  Plus,
  Search,
  TrendingUp,
  User,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AutoRefresh } from "@/components/layout/auto-refresh";
import { OverdueBadge } from "@/components/leads/overdue-badge";
import { StageBadge } from "@/components/leads/stage-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type {
  DashboardSummaryCategory,
  DashboardSummaryLeadItem,
} from "@/lib/queries/monitoring";
import { cn } from "@/lib/utils/cn";
import { formatWibDate, formatWibDateTime } from "@/lib/utils/date";
import { toWhatsAppUrl } from "@/lib/utils/phone";

interface CategoryMeta {
  slug: DashboardSummaryCategory;
  title: string;
  shortLabel: string;
  description: string;
  accentText: string;
  accentBg: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORY_LIST: CategoryMeta[] = [
  {
    slug: "total-prospek",
    title: "Total Prospek",
    shortLabel: "Total Prospek",
    description: "Seluruh prospek masuk (aktif) pada periode yang dipilih.",
    accentText: "text-teal-700",
    accentBg: "bg-teal-50 border-teal-200",
    icon: Users,
  },
  {
    slug: "test-drive",
    title: "Prospek Test Drive",
    shortLabel: "Test Drive",
    description: "Daftar calon pelanggan yang berada pada tahap Test Drive.",
    accentText: "text-indigo-700",
    accentBg: "bg-indigo-50 border-indigo-200",
    icon: Car,
  },
  {
    slug: "spk",
    title: "Prospek SPK",
    shortLabel: "SPK",
    description: "Daftar prospek yang sudah masuk tahap Surat Pemesanan Kendaraan (SPK).",
    accentText: "text-emerald-700",
    accentBg: "bg-emerald-50 border-emerald-200",
    icon: Flame,
  },
  {
    slug: "do",
    title: "Prospek DO (Delivery Order)",
    shortLabel: "DO",
    description: "Daftar prospek yang sudah menyelesaikan serah terima kendaraan (DO).",
    accentText: "text-green-700",
    accentBg: "bg-green-50 border-green-200",
    icon: TrendingUp,
  },
  {
    slug: "lost",
    title: "Prospek Lost",
    shortLabel: "Lost",
    description: "Daftar prospek gagal closing beserta alasan Lost untuk bahan evaluasi.",
    accentText: "text-slate-700",
    accentBg: "bg-slate-100 border-slate-300",
    icon: XCircle,
  },
];

export function DashboardSummaryDetailClient({
  category,
  filter,
  leads,
  salesBreakdown,
  modelBreakdown,
}: {
  category: DashboardSummaryCategory;
  filter: {
    mode: "month" | "range";
    month: string;
    dateFrom: string;
    dateTo: string;
    periodLabel: string;
  };
  leads: DashboardSummaryLeadItem[];
  salesBreakdown: Array<{ id: string; name: string; count: number }>;
  modelBreakdown: Array<{ name: string; count: number }>;
}) {
  const [search, setSearch] = useState("");
  const [selectedSalesId, setSelectedSalesId] = useState("");

  const meta =
    CATEGORY_LIST.find((c) => c.slug === category) ?? CATEGORY_LIST[0];
  const HeaderIcon = meta.icon;

  const periodQueryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("mode", filter.mode);
    if (filter.mode === "month") {
      params.set("month", filter.month);
    } else {
      params.set("dateFrom", filter.dateFrom);
      params.set("dateTo", filter.dateTo);
    }
    return params.toString();
  }, [filter]);

  const dashboardHref = `/dashboard?${periodQueryString}`;

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (selectedSalesId && lead.owner_id !== selectedSalesId) {
        return false;
      }
      if (!q) return true;
      return (
        lead.customer_name.toLowerCase().includes(q) ||
        lead.phone_normalized.toLowerCase().includes(q) ||
        lead.owner_name.toLowerCase().includes(q) ||
        lead.car_model_name.toLowerCase().includes(q) ||
        (lead.spk_number ?? "").toLowerCase().includes(q) ||
        (lead.lost_reason_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [leads, search, selectedSalesId]);

  const stageColumnTitle =
    category === "test-drive"
      ? "Tanggal Test Drive"
      : category === "spk"
        ? "Info SPK"
        : category === "do"
          ? "Info DO & SPK"
          : category === "lost"
            ? "Alasan Lost"
            : "Tahap & Respon";

  return (
    <div className="space-y-5">
      <AutoRefresh intervalMs={60_000} />

      {/* Header & Tombol Kembali */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <Link
            href={dashboardHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Dashboard
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl border",
                meta.accentBg,
                meta.accentText
              )}
            >
              <HeaderIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {meta.title}
                </h1>
                <Badge>{leads.length} Prospek</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{meta.description}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold text-foreground">
            <Calendar className="h-3.5 w-3.5 text-teal-600" />
            <span>Periode: {filter.periodLabel}</span>
          </div>
          <Link href="/prospek/baru">
            <Button size="sm" variant="secondary">
              <Plus className="h-4 w-4" />
              Tambah Prospek
            </Button>
          </Link>
        </div>
      </div>

      {/* Tab Pindah Cepat Antar 5 Kategori Ringkasan */}
      <div className="flex flex-wrap gap-2">
        {CATEGORY_LIST.map((item) => {
          const Icon = item.icon;
          const active = item.slug === category;
          return (
            <Link
              key={item.slug}
              href={`/dashboard/ringkasan/${item.slug}?${periodQueryString}`}
              className={cn(
                "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition sm:text-sm",
                active
                  ? "border-teal-600 bg-aletra-gradient text-white shadow-sm"
                  : "border-border bg-white text-foreground hover:bg-muted"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </div>

      {/* Ringkasan Sebaran per Sales & per Tipe Mobil */}
      {leads.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-foreground">
                Sebaran per Sales
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2 pt-0">
              {salesBreakdown.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setSelectedSalesId((prev) => (prev === s.id ? "" : s.id))
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition",
                    selectedSalesId === s.id
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-border bg-muted/40 text-foreground hover:border-teal-400"
                  )}
                >
                  <span>{s.name}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                      selectedSalesId === s.id
                        ? "bg-white/20 text-white"
                        : "bg-white text-teal-700"
                    )}
                  >
                    {s.count}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-foreground">
                Sebaran per Tipe Mobil
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2 pt-0">
              {modelBreakdown.map((m) => (
                <span
                  key={m.name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-foreground"
                >
                  <span>{m.name}</span>
                  <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-teal-700">
                    {m.count}
                  </span>
                </span>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bar Pencarian & Filter Cepat */}
      {leads.length > 0 && (
        <Card>
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari nama pelanggan, nomor HP, Sales, tipe mobil, atau nomor SPK..."
                className="pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-56">
              <Select
                value={selectedSalesId}
                onChange={(e) => setSelectedSalesId(e.target.value)}
              >
                <option value="">Semua Sales ({salesBreakdown.length})</option>
                {salesBreakdown.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.count})
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Daftar Prospek */}
      {filteredLeads.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileCheck2 className="mb-3 h-8 w-8 text-muted-foreground/60" />
            <p className="text-base font-semibold text-foreground">
              {leads.length === 0
                ? `Belum ada data ${meta.shortLabel} pada periode ${filter.periodLabel}`
                : "Tidak ada prospek yang cocok dengan pencarian"}
            </p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {leads.length === 0
                ? "Ubah periode di Dashboard atau catat prospek baru untuk mulai memantau."
                : "Coba hapus kata kunci pencarian atau pilih Semua Sales."}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href={dashboardHref}>
                <Button variant="outline">
                  <ArrowLeft className="h-4 w-4" />
                  Kembali ke Dashboard
                </Button>
              </Link>
              {leads.length === 0 ? (
                <Link href="/prospek/baru">
                  <Button>
                    <Plus className="h-4 w-4" />
                    Tambah Prospek Baru
                  </Button>
                </Link>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setSelectedSalesId("");
                  }}
                >
                  Reset Pencarian
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Menampilkan{" "}
            <strong className="text-foreground">{filteredLeads.length}</strong>{" "}
            dari {leads.length} prospek
          </p>

          {/* Kartu Mobile */}
          <div className="space-y-3 md:hidden">
            {filteredLeads.map((lead) => (
              <Card key={lead.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/prospek/${lead.id}`}
                        className="block truncate text-base font-semibold text-foreground hover:text-teal-700"
                      >
                        {lead.customer_name}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {lead.phone_normalized}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StageBadge stage={lead.stage} />
                      <OverdueBadge
                        stage={lead.stage}
                        firstContactedAt={lead.first_contacted_at}
                        createdAt={lead.created_at}
                        isArchived={false}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-2.5 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5 truncate">
                      <Car className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span className="truncate">{lead.car_model_name}</span>
                    </div>
                    <div className="truncate text-right">{lead.source_name}</div>
                    <div className="col-span-2 flex items-center gap-1.5 border-t border-border/60 pt-1.5 text-foreground">
                      <User className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span className="truncate">
                        Sales: <strong>{lead.owner_name}</strong>
                      </span>
                    </div>

                    {category === "test-drive" && lead.test_drive_date && (
                      <div className="col-span-2 font-medium text-indigo-700">
                        Jadwal Test Drive: {formatWibDate(lead.test_drive_date)}
                      </div>
                    )}
                    {category === "spk" && (
                      <div className="col-span-2 font-medium text-emerald-700">
                        SPK: {lead.spk_number ?? "-"}
                        {lead.spk_date ? ` (${formatWibDate(lead.spk_date)})` : ""}
                      </div>
                    )}
                    {category === "do" && (
                      <div className="col-span-2 font-medium text-green-700">
                        Tanggal DO:{" "}
                        {lead.do_date ? formatWibDate(lead.do_date) : "-"}
                        {lead.spk_number ? ` · SPK: ${lead.spk_number}` : ""}
                      </div>
                    )}
                    {category === "lost" && (
                      <div className="col-span-2 text-slate-700">
                        Alasan: <strong>{lead.lost_reason_name ?? "-"}</strong>
                        {lead.lost_note ? ` — ${lead.lost_note}` : ""}
                      </div>
                    )}

                    <div className="col-span-2 text-[11px]">
                      Masuk: {formatWibDateTime(lead.created_at)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={toWhatsAppUrl(lead.phone_normalized)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp
                    </a>
                    <Link
                      href={`/prospek/${lead.id}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-input bg-white px-3 text-sm font-semibold text-foreground transition hover:bg-muted"
                    >
                      Detail
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Tabel Laptop */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Pelanggan</th>
                    <th className="px-4 py-3">Tipe & Sumber</th>
                    <th className="px-4 py-3">Sales</th>
                    <th className="px-4 py-3">{stageColumnTitle}</th>
                    <th className="px-4 py-3">Masuk (WIB)</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-white">
                  {filteredLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-muted/25">
                      <td className="px-4 py-3">
                        <Link
                          href={`/prospek/${lead.id}`}
                          className="font-semibold text-foreground hover:text-teal-700"
                        >
                          {lead.customer_name}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {lead.phone_normalized}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">
                          {lead.car_model_name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {lead.source_name}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {lead.owner_name}
                      </td>
                      <td className="px-4 py-3">
                        {category === "test-drive" ? (
                          <div className="font-semibold text-indigo-700">
                            {lead.test_drive_date
                              ? formatWibDate(lead.test_drive_date)
                              : "-"}
                          </div>
                        ) : category === "spk" ? (
                          <div>
                            <div className="font-semibold text-emerald-700">
                              {lead.spk_number ?? "-"}
                            </div>
                            {lead.spk_date && (
                              <div className="text-xs text-muted-foreground">
                                {formatWibDate(lead.spk_date)}
                              </div>
                            )}
                          </div>
                        ) : category === "do" ? (
                          <div>
                            <div className="font-semibold text-green-700">
                              {lead.do_date ? formatWibDate(lead.do_date) : "-"}
                            </div>
                            {lead.spk_number && (
                              <div className="text-xs text-muted-foreground">
                                SPK: {lead.spk_number}
                              </div>
                            )}
                          </div>
                        ) : category === "lost" ? (
                          <div>
                            <div className="font-medium text-slate-800">
                              {lead.lost_reason_name ?? "-"}
                            </div>
                            {lead.lost_note && (
                              <div className="line-clamp-2 text-xs text-muted-foreground">
                                {lead.lost_note}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StageBadge stage={lead.stage} />
                            <OverdueBadge
                              stage={lead.stage}
                              firstContactedAt={lead.first_contacted_at}
                              createdAt={lead.created_at}
                              isArchived={false}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        <div>{formatWibDateTime(lead.created_at)}</div>
                        {lead.next_followup_date && (
                          <div className="mt-0.5 text-teal-700">
                            FU: {formatWibDate(lead.next_followup_date)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <a
                            href={toWhatsAppUrl(lead.phone_normalized)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WA
                          </a>
                          <Link href={`/prospek/${lead.id}`}>
                            <Button size="sm" variant="outline">
                              Detail
                            </Button>
                          </Link>
                        </div>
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
