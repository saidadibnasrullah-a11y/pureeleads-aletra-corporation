"use client";

import {
  Archive,
  ArrowRightLeft,
  Car,
  ChevronRight,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  SlidersHorizontal,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { transferLeadsBulkAction } from "@/app/actions/leads";
import { AutoRefresh } from "@/components/layout/auto-refresh";
import { OverdueBadge } from "@/components/leads/overdue-badge";
import { StageBadge } from "@/components/leads/stage-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { getProfileRoleLabel, isManagerRole } from "@/lib/auth/roles";
import type { LeadFilters, LeadListItem } from "@/lib/queries/leads";
import { formatWibDate, formatWibDateTime } from "@/lib/utils/date";
import { toWhatsAppUrl } from "@/lib/utils/phone";
import { LEAD_STAGES } from "@/lib/validators/leads";
import { LEAD_STAGE_META, type UserRole } from "@/types/database";

export function LeadsListClient({
  leads,
  userRole,
  initialFilters,
  carModels,
  leadSources,
  activeTeam,
}: {
  leads: LeadListItem[];
  userRole: UserRole;
  initialFilters: LeadFilters;
  carModels: Array<{ id: string; name: string }>;
  leadSources: Array<{ id: string; name: string }>;
  activeTeam: Array<{
    id: string;
    full_name: string;
    role: UserRole;
    job_title?: string | null;
  }>;
}) {
  const router = useRouter();
  const isManager = isManagerRole(userRole);
  const [filters, setFilters] = useState<LeadFilters>(initialFilters);
  const [showFilters, setShowFilters] = useState(
    Boolean(
      initialFilters.stage ||
        initialFilters.sourceId ||
        initialFilters.carModelId ||
        initialFilters.ownerId ||
        initialFilters.dateFrom ||
        initialFilters.dateTo ||
        initialFilters.archived
    )
  );

  // State pemilihan massal untuk SPV
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkTargetOwnerId, setBulkTargetOwnerId] = useState(
    activeTeam.find((m) => m.role === "sales")?.id ?? activeTeam[0]?.id ?? ""
  );
  const [bulkReason, setBulkReason] = useState("");
  const [isTransferring, startTransfer] = useTransition();

  const applyFilters = (next: LeadFilters) => {
    const params = new URLSearchParams();
    if (next.q?.trim()) params.set("q", next.q.trim());
    if (next.stage) params.set("stage", next.stage);
    if (next.sourceId) params.set("sourceId", next.sourceId);
    if (next.carModelId) params.set("carModelId", next.carModelId);
    if (next.ownerId) params.set("ownerId", next.ownerId);
    if (next.dateFrom) params.set("dateFrom", next.dateFrom);
    if (next.dateTo) params.set("dateTo", next.dateTo);
    if (next.archived && next.archived !== "active") {
      params.set("archived", next.archived);
    }
    const qs = params.toString();
    setSelectedIds([]);
    router.push(qs ? `/prospek?${qs}` : "/prospek");
  };

  const resetFilters = () => {
    setFilters({});
    setSelectedIds([]);
    router.push("/prospek");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelected =
    leads.length > 0 && leads.every((l) => selectedIds.includes(l.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l) => l.id));
    }
  };

  const handleBulkTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    startTransfer(async () => {
      const res = await transferLeadsBulkAction({
        leadIds: selectedIds,
        toOwnerId: bulkTargetOwnerId,
        reason: bulkReason,
      });
      if (res.ok) {
        toast.success(res.message);
        setSelectedIds([]);
        setBulkReason("");
        setBulkModalOpen(false);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="space-y-4">
      <AutoRefresh intervalMs={60_000} />

      {/* Bar Pencarian & Aksi */}
      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters(filters);
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari nama pelanggan, nomor HP, atau nomor SPK..."
                className="pl-10"
                value={filters.q ?? ""}
                onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <Button type="submit" className="w-full sm:w-auto">
                Cari
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowFilters((v) => !v)}
                className="w-full sm:w-auto"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filter
              </Button>
              <Link href="/prospek/baru" className="col-span-2 sm:col-span-1">
                <Button type="button" variant="secondary" className="w-full sm:w-auto">
                  <Plus className="h-4 w-4" />
                  Tambah Prospek
                </Button>
              </Link>
            </div>
          </form>

          {showFilters && (
            <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Tahap
                </label>
                <Select
                  value={filters.stage ?? ""}
                  onChange={(e) => {
                    const next = { ...filters, stage: e.target.value || undefined };
                    setFilters(next);
                    applyFilters(next);
                  }}
                >
                  <option value="">Semua Tahap</option>
                  {LEAD_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {LEAD_STAGE_META[st].label}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Sumber Prospek
                </label>
                <Select
                  value={filters.sourceId ?? ""}
                  onChange={(e) => {
                    const next = { ...filters, sourceId: e.target.value || undefined };
                    setFilters(next);
                    applyFilters(next);
                  }}
                >
                  <option value="">Semua Sumber</option>
                  {leadSources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>

              {isManager && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Sales Pemegang
                    </label>
                    <Select
                      value={filters.ownerId ?? ""}
                      onChange={(e) => {
                        const next = {
                          ...filters,
                          ownerId: e.target.value || undefined,
                        };
                        setFilters(next);
                        applyFilters(next);
                      }}
                    >
                      <option value="">Semua Sales</option>
                      {activeTeam.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.full_name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Tipe Mobil
                    </label>
                    <Select
                      value={filters.carModelId ?? ""}
                      onChange={(e) => {
                        const next = {
                          ...filters,
                          carModelId: e.target.value || undefined,
                        };
                        setFilters(next);
                        applyFilters(next);
                      }}
                    >
                      <option value="">Semua Tipe Mobil</option>
                      {carModels.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Masuk Dari Tanggal
                    </label>
                    <Input
                      type="date"
                      value={filters.dateFrom ?? ""}
                      onChange={(e) => {
                        const next = {
                          ...filters,
                          dateFrom: e.target.value || undefined,
                        };
                        setFilters(next);
                        applyFilters(next);
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Sampai Tanggal
                    </label>
                    <Input
                      type="date"
                      value={filters.dateTo ?? ""}
                      onChange={(e) => {
                        const next = {
                          ...filters,
                          dateTo: e.target.value || undefined,
                        };
                        setFilters(next);
                        applyFilters(next);
                      }}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Status Arsip
                </label>
                <Select
                  value={filters.archived ?? "active"}
                  onChange={(e) => {
                    const next = { ...filters, archived: e.target.value };
                    setFilters(next);
                    applyFilters(next);
                  }}
                >
                  <option value="active">Prospek Aktif</option>
                  <option value="only">Diarsipkan</option>
                  <option value="all">Semua (Aktif + Arsip)</option>
                </Select>
              </div>

              <div className="flex items-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={resetFilters}
                  className="w-full sm:w-auto"
                >
                  <X className="h-4 w-4" />
                  Reset Filter
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bar Aksi Pemindahan Massal Admin/SPV */}
      {isManager && leads.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3">
          <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm font-medium text-teal-950">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              className="h-5 w-5 rounded border-teal-400 text-teal-600 focus:ring-teal-500"
            />
            <span>
              {selectedIds.length > 0
                ? `${selectedIds.length} prospek dipilih`
                : "Pilih semua prospek untuk dipindahkan"}
            </span>
          </label>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSelectedIds([])}
              >
                Batal Pilih
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setBulkModalOpen(true)}
              >
                <ArrowRightLeft className="h-4 w-4" />
                Pindahkan ({selectedIds.length})
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Ringkasan Jumlah */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Menampilkan <strong className="text-foreground">{leads.length}</strong> prospek
        </span>
      </div>

      {/* State Kosong */}
      {leads.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-base font-semibold text-foreground">
              Belum ada prospek yang ditemukan
            </p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Coba ubah filter pencarian atau tambahkan prospek baru ke dalam sistem.
            </p>
            <Link href="/prospek/baru" className="mt-4">
              <Button>
                <Plus className="h-4 w-4" />
                Tambah Prospek Baru
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Tampilan Kartu Mobile (< md) */}
          <div className="space-y-3 md:hidden">
            {leads.map((lead) => (
              <Card key={lead.id} className="overflow-hidden">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      {isManager && (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                          aria-label={`Pilih ${lead.customer_name}`}
                          className="mt-1 h-5 w-5 shrink-0 rounded border-input text-teal-600"
                        />
                      )}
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
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StageBadge stage={lead.stage} />
                      <OverdueBadge
                        stage={lead.stage}
                        firstContactedAt={lead.first_contacted_at}
                        createdAt={lead.created_at}
                        isArchived={lead.is_archived}
                      />
                      {lead.is_archived && (
                        <Badge variant="outline" className="gap-1 text-[10px]">
                          <Archive className="h-3 w-3" /> Arsip
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-2.5 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5 truncate">
                      <Car className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span className="truncate">{lead.car_model?.name ?? "-"}</span>
                    </div>
                    <div className="truncate text-right">
                      {lead.source?.name ?? "-"}
                    </div>
                    {isManager && (
                      <div className="col-span-2 flex items-center gap-1.5 border-t border-border/60 pt-1.5 text-foreground">
                        <User className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                        <span className="truncate">
                          Sales: <strong>{lead.owner?.full_name ?? "-"}</strong>
                        </span>
                      </div>
                    )}
                    <div className="col-span-2 text-[11px]">
                      Masuk: {formatWibDateTime(lead.created_at)}
                      {lead.next_followup_date && (
                        <> · Follow-up: {formatWibDate(lead.next_followup_date)}</>
                      )}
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

          {/* Tampilan Tabel Laptop (md+) */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
                  <tr>
                    {isManager && (
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={toggleSelectAll}
                          aria-label="Pilih semua prospek"
                          className="h-4 w-4 rounded border-input text-teal-600"
                        />
                      </th>
                    )}
                    <th className="px-4 py-3">Pelanggan</th>
                    <th className="px-4 py-3">Tipe & Sumber</th>
                    {isManager && <th className="px-4 py-3">Sales</th>}
                    <th className="px-4 py-3">Tahap & Respon</th>
                    <th className="px-4 py-3">Masuk (WIB)</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {leads.map((lead) => (
                    <tr key={lead.id} className="transition-colors hover:bg-teal-50/30">
                      {isManager && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(lead.id)}
                            onChange={() => toggleSelect(lead.id)}
                            aria-label={`Pilih ${lead.customer_name}`}
                            className="h-4 w-4 rounded border-input text-teal-600"
                          />
                        </td>
                      )}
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
                          {lead.car_model?.name ?? "-"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {lead.source?.name ?? "-"}
                        </div>
                      </td>
                      {isManager && (
                        <td className="px-4 py-3 text-foreground">
                          {lead.owner?.full_name ?? "-"}
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StageBadge stage={lead.stage} />
                          <OverdueBadge
                            stage={lead.stage}
                            firstContactedAt={lead.first_contacted_at}
                            createdAt={lead.created_at}
                            isArchived={lead.is_archived}
                          />
                          {lead.is_archived && (
                            <Badge variant="outline" className="text-[10px]">
                              Arsip
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        <div>{formatWibDateTime(lead.created_at)}</div>
                        {lead.next_followup_date && (
                          <div className="mt-0.5 text-teal-700">
                            Follow-up: {formatWibDate(lead.next_followup_date)}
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

      {/* Modal Pemindahan Massal SPV */}
      <ModalDialog
        open={bulkModalOpen}
        onClose={() => !isTransferring && setBulkModalOpen(false)}
        title={`Pindahkan ${selectedIds.length} Prospek`}
        description="Pilih Sales tujuan dan tuliskan alasan pemindahan (riwayat tercatat otomatis)."
      >
        <form onSubmit={handleBulkTransfer} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="bulkOwner">Sales Tujuan *</Label>
            <Select
              id="bulkOwner"
              required
              value={bulkTargetOwnerId}
              onChange={(e) => setBulkTargetOwnerId(e.target.value)}
            >
              {activeTeam.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name} ({getProfileRoleLabel(m.role, m.job_title)})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bulkReason">Alasan Pemindahan</Label>
            <Input
              id="bulkReason"
              placeholder="Contoh: Sales sebelumnya sedang cuti / resign"
              value={bulkReason}
              onChange={(e) => setBulkReason(e.target.value)}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isTransferring}
              onClick={() => setBulkModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isTransferring}>
              {isTransferring ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memindahkan...
                </>
              ) : (
                "Pindahkan Sekarang"
              )}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
