"use client";

import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  Clock,
  History,
  Loader2,
  Lock,
  MessageCircle,
  Save,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  assignLeadAction,
  changeLeadStageAction,
  markLeadContactedAction,
  toggleArchiveLeadAction,
  updateLeadDetailsAction,
} from "@/app/actions/leads";
import { AutoRefresh } from "@/components/layout/auto-refresh";
import { OverdueBadge } from "@/components/leads/overdue-badge";
import { StageBadge } from "@/components/leads/stage-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getProfileRoleLabel, isManagerRole } from "@/lib/auth/roles";
import type { LeadDetailData } from "@/lib/queries/leads";
import {
  formatWibDate,
  formatWibDateTime,
  getTodayWibIso,
} from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";
import { toWhatsAppUrl } from "@/lib/utils/phone";
import { LEAD_STAGES } from "@/lib/validators/leads";
import { LEAD_STAGE_META, type LeadStage, type UserRole } from "@/types/database";

export function LeadDetailClient({
  detail,
  userRole,
  carModels,
  leadSources,
  lostReasons,
  activeTeam,
}: {
  detail: LeadDetailData;
  userRole: UserRole;
  carModels: Array<{ id: string; name: string }>;
  leadSources: Array<{ id: string; name: string }>;
  lostReasons: Array<{ id: string; name: string }>;
  activeTeam: Array<{
    id: string;
    full_name: string;
    role: UserRole;
    job_title?: string | null;
  }>;
}) {
  const router = useRouter();
  const { lead, history, transfers } = detail;

  const isManager = isManagerRole(userRole);
  const isDoLockedForSales = lead.stage === "do" && !isManager;
  const todayWib = getTodayWibIso();

  // State edit detail
  const [customerName, setCustomerName] = useState(lead.customer_name);
  const [sourceId, setSourceId] = useState(lead.source_id);
  const [carModelId, setCarModelId] = useState(lead.car_model_id);
  const [nextFollowupDate, setNextFollowupDate] = useState(
    lead.next_followup_date ?? ""
  );
  const [notes, setNotes] = useState(lead.notes ?? "");

  // State SPV bagikan/pindahkan
  const [transferOwnerId, setTransferOwnerId] = useState(lead.owner_id);
  const [transferReason, setTransferReason] = useState("");

  // State modal ubah tahap
  const [pendingStage, setPendingStage] = useState<LeadStage | null>(null);
  const [testDriveDate, setTestDriveDate] = useState(
    lead.test_drive_date ?? todayWib
  );
  const [spkNumber, setSpkNumber] = useState(lead.spk_number ?? "");
  const [spkDate, setSpkDate] = useState(lead.spk_date ?? todayWib);
  const [doDate, setDoDate] = useState(lead.do_date ?? todayWib);
  const [lostReasonId, setLostReasonId] = useState(
    lead.lost_reason_id ?? lostReasons[0]?.id ?? ""
  );
  const [lostNote, setLostNote] = useState(lead.lost_note ?? "");
  const [reopenNote, setReopenNote] = useState("");

  // Modal arsip
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);

  const [isSavingDetails, startSaveDetails] = useTransition();
  const [isChangingStage, startChangeStage] = useTransition();
  const [isAssigning, startAssign] = useTransition();
  const [isArchiving, startArchive] = useTransition();
  const [isMarkingContacted, startMarkContacted] = useTransition();

  const responseMinutes =
    lead.first_contacted_at !== null
      ? Math.max(
          0,
          Math.round(
            (new Date(lead.first_contacted_at).getTime() -
              new Date(lead.created_at).getTime()) /
              60000
          )
        )
      : null;

  const needsStageDialog = (targetStage: LeadStage) => {
    const isReopening = lead.stage === "lost" && targetStage !== "lost";
    return (
      isReopening ||
      targetStage === "test_drive" ||
      targetStage === "spk" ||
      targetStage === "do" ||
      targetStage === "lost"
    );
  };

  const handleSelectStage = (targetStage: LeadStage) => {
    if (isDoLockedForSales || targetStage === lead.stage) return;

    if (needsStageDialog(targetStage)) {
      setReopenNote("");
      setPendingStage(targetStage);
      return;
    }

    startChangeStage(async () => {
      const res = await changeLeadStageAction({
        leadId: lead.id,
        toStage: targetStage,
      });
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleConfirmStageModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingStage) return;

    startChangeStage(async () => {
      const res = await changeLeadStageAction({
        leadId: lead.id,
        toStage: pendingStage,
        testDriveDate: pendingStage === "test_drive" ? testDriveDate : null,
        spkNumber: pendingStage === "spk" ? spkNumber : null,
        spkDate: pendingStage === "spk" ? spkDate : null,
        doDate: pendingStage === "do" ? doDate : null,
        lostReasonId: pendingStage === "lost" ? lostReasonId : null,
        lostNote: pendingStage === "lost" ? lostNote : null,
        reopenNote:
          lead.stage === "lost" && pendingStage !== "lost" ? reopenNote : null,
      });

      if (res.ok) {
        toast.success(res.message);
        setPendingStage(null);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    startSaveDetails(async () => {
      const res = await updateLeadDetailsAction({
        leadId: lead.id,
        customerName,
        sourceId,
        carModelId,
        nextFollowupDate: nextFollowupDate || null,
        notes,
      });
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleAssignOwner = (e: React.FormEvent) => {
    e.preventDefault();
    startAssign(async () => {
      const res = await assignLeadAction({
        leadId: lead.id,
        toOwnerId: transferOwnerId,
        reason: transferReason,
      });
      if (res.ok) {
        toast.success(res.message);
        setTransferReason("");
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleToggleArchive = () => {
    startArchive(async () => {
      const res = await toggleArchiveLeadAction(lead.id, !lead.is_archived);
      if (res.ok) {
        toast.success(res.message);
        setArchiveConfirmOpen(false);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="space-y-5">
      <AutoRefresh intervalMs={60_000} />
      {/* Header Eksekutif Prospek & Aksi Cepat */}
      <div className="relative overflow-hidden rounded-2xl bg-aletra-header p-5 text-white shadow-lg shadow-teal-950/15 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 h-44 w-44 rounded-full bg-cyan-400/15 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-2">
            <Link
              href="/prospek"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Daftar Prospek
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {lead.customer_name}
              </h1>
              <StageBadge stage={lead.stage} />
              <OverdueBadge
                stage={lead.stage}
                firstContactedAt={lead.first_contacted_at}
                createdAt={lead.created_at}
                isArchived={lead.is_archived}
              />
              {lead.is_archived && (
                <Badge
                  variant="outline"
                  className="gap-1 border-white/25 bg-white/10 text-white"
                >
                  <Archive className="h-3 w-3" /> Diarsipkan
                </Badge>
              )}
            </div>
            <p className="text-xs text-teal-100/85 sm:text-sm">
              <span className="font-semibold text-white">{lead.phone_normalized}</span>{" "}
              · Pemegang:{" "}
              <strong className="text-white">
                {lead.owner?.full_name ?? "-"}
              </strong>
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
            <a
              href={toWhatsAppUrl(lead.phone_normalized)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-emerald-700 shadow-md transition hover:bg-emerald-50 sm:w-auto"
            >
              <MessageCircle className="h-4 w-4" />
              Hubungi via WhatsApp
            </a>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              {lead.stage === "new_lead" && (
                <button
                  type="button"
                  disabled={isMarkingContacted}
                  onClick={() => {
                    startMarkContacted(async () => {
                      const res = await markLeadContactedAction(lead.id);
                      if (res.ok) {
                        toast.success(res.message);
                        router.refresh();
                      } else {
                        toast.error(res.message);
                      }
                    });
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/20 px-3 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/30 disabled:opacity-50"
                >
                  {isMarkingContacted ? "Memproses..." : "Sudah Dihubungi"}
                </button>
              )}
              <button
                type="button"
                disabled={isDoLockedForSales || isArchiving}
                onClick={() => setArchiveConfirmOpen(true)}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-3.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/25 disabled:opacity-50 ${
                  lead.stage !== "new_lead" ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                {lead.is_archived ? (
                  <>
                    <ArchiveRestore className="h-4 w-4" />
                    Pulihkan
                  </>
                ) : (
                  <>
                    <Archive className="h-4 w-4" />
                    Arsipkan
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {isDoLockedForSales && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Prospek ini sudah berstatus <strong>DO</strong>. Perubahan atau
            koreksi hanya dapat dilakukan oleh Admin atau Supervisor (SPV).
          </span>
        </div>
      )}

      {/* 8 Tahapan Prospek */}
      <Card className="overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Tahap Prospek (8 Tahapan)</CardTitle>
          <CardDescription>
            Pilih tahap terbaru. Tahap Test Drive, SPK, DO, dan Lost akan meminta isian wajib sebelum disimpan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LEAD_STAGES.map((st) => {
              const active = lead.stage === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={isChangingStage || isDoLockedForSales || active}
                  onClick={() => handleSelectStage(st)}
                  className={cn(
                    "flex min-h-[44px] items-center justify-center rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm",
                    active
                      ? "border-teal-600 bg-aletra-gradient text-white shadow-sm"
                      : "border-border bg-white text-foreground hover:border-teal-300 hover:bg-teal-50/60",
                    isDoLockedForSales && !active && "cursor-not-allowed opacity-50"
                  )}
                >
                  {LEAD_STAGE_META[st].label}
                </button>
              );
            })}
          </div>

          {/* Info khusus tahap yang tercatat */}
          <div className="mt-4 grid gap-3 rounded-xl bg-muted/50 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="text-muted-foreground">Waktu Masuk</span>
              <p className="mt-0.5 font-semibold text-foreground">
                {formatWibDateTime(lead.created_at)}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Pertama Dihubungi</span>
              <p className="mt-0.5 font-semibold text-foreground">
                {lead.first_contacted_at
                  ? `${formatWibDateTime(lead.first_contacted_at)} (${responseMinutes} mnt)`
                  : "Belum dihubungi"}
              </p>
            </div>
            {lead.test_drive_date && (
              <div>
                <span className="text-muted-foreground">Tanggal Test Drive</span>
                <p className="mt-0.5 font-semibold text-foreground">
                  {formatWibDate(lead.test_drive_date)}
                </p>
              </div>
            )}
            {lead.spk_number && (
              <div>
                <span className="text-muted-foreground">SPK</span>
                <p className="mt-0.5 font-semibold text-foreground">
                  {lead.spk_number}
                  {lead.spk_date ? ` (${formatWibDate(lead.spk_date)})` : ""}
                </p>
              </div>
            )}
            {lead.do_date && (
              <div>
                <span className="text-muted-foreground">Tanggal DO</span>
                <p className="mt-0.5 font-semibold text-foreground">
                  {formatWibDate(lead.do_date)}
                </p>
              </div>
            )}
            {lead.lost_reason && (
              <div className="sm:col-span-2">
                <span className="text-muted-foreground">Alasan Lost</span>
                <p className="mt-0.5 font-semibold text-foreground">
                  {lead.lost_reason.name}
                  {lead.lost_note ? ` — ${lead.lost_note}` : ""}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Edit Detail & Catatan */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Detail & Catatan Prospek</CardTitle>
            <CardDescription>
              Perbarui data pelanggan, jadwal follow-up berikutnya, atau catatan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveDetails} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="detailName">Nama Pelanggan</Label>
                <Input
                  id="detailName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  disabled={isDoLockedForSales || isSavingDetails}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="detailSource">Sumber Prospek</Label>
                  <Select
                    id="detailSource"
                    value={sourceId}
                    onChange={(e) => setSourceId(e.target.value)}
                    disabled={isDoLockedForSales || isSavingDetails}
                  >
                    {leadSources.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="detailCar">Tipe Mobil</Label>
                  <Select
                    id="detailCar"
                    value={carModelId}
                    onChange={(e) => setCarModelId(e.target.value)}
                    disabled={isDoLockedForSales || isSavingDetails}
                  >
                    {carModels.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detailFollowup">Tanggal Follow-up Berikutnya</Label>
                <Input
                  id="detailFollowup"
                  type="date"
                  value={nextFollowupDate}
                  onChange={(e) => setNextFollowupDate(e.target.value)}
                  disabled={isDoLockedForSales || isSavingDetails}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detailNotes">Catatan</Label>
                <Textarea
                  id="detailNotes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={isDoLockedForSales || isSavingDetails}
                  placeholder="Tulis hasil komunikasi atau kebutuhan pelanggan..."
                />
              </div>

              {!isDoLockedForSales && (
                <Button type="submit" disabled={isSavingDetails}>
                  {isSavingDetails ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Simpan Perubahan
                    </>
                  )}
                </Button>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Kolom Kanan: Bagikan (Admin/SPV) + Riwayat */}
        <div className="space-y-5">
          {isManager && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 text-teal-700">
                  <UserCheck className="h-4 w-4" />
                  <CardTitle className="text-base">
                    Bagikan / Pindahkan Sales
                  </CardTitle>
                </div>
                <CardDescription>
                  Serahkan prospek ini ke Sales lain; riwayat pemindahan tercatat otomatis.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAssignOwner} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="transferOwner">Sales Pemegang</Label>
                    <Select
                      id="transferOwner"
                      value={transferOwnerId}
                      onChange={(e) => setTransferOwnerId(e.target.value)}
                      disabled={isAssigning}
                    >
                      {activeTeam.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.full_name} ({getProfileRoleLabel(m.role, m.job_title)})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="transferReason">Alasan (Opsional)</Label>
                    <Input
                      id="transferReason"
                      placeholder="Contoh: Pembagian lead pameran / cuti"
                      value={transferReason}
                      onChange={(e) => setTransferReason(e.target.value)}
                      disabled={isAssigning}
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="secondary"
                    className="w-full"
                    disabled={isAssigning || transferOwnerId === lead.owner_id}
                  >
                    {isAssigning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Memindahkan...
                      </>
                    ) : (
                      "Simpan Pemegang"
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Riwayat Tahap */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 text-teal-700">
                <History className="h-4 w-4" />
                <CardTitle className="text-base">Riwayat Tahap</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {history.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Belum ada riwayat perpindahan tahap.
                </p>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border/70 bg-muted/30 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold text-foreground">
                      {item.from_stage ? (
                        <>
                          <span>{LEAD_STAGE_META[item.from_stage].label}</span>
                          <ArrowRight className="h-3 w-3 text-muted-foreground" />
                        </>
                      ) : (
                        <span className="text-muted-foreground">Awal:</span>
                      )}
                      <span className="text-teal-700">
                        {LEAD_STAGE_META[item.to_stage].label}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>{formatWibDateTime(item.changed_at)}</span>
                    </div>
                    {item.changer?.full_name && (
                      <p className="mt-0.5 text-muted-foreground">
                        Oleh: {item.changer.full_name}
                      </p>
                    )}
                  </div>
                ))
              )}

              {transfers.length > 0 && (
                <div className="border-t border-border pt-3">
                  <p className="mb-2 text-xs font-semibold text-foreground">
                    Riwayat Pemindahan Sales
                  </p>
                  <div className="space-y-2">
                    {transfers.map((tr) => (
                      <div
                        key={tr.id}
                        className="rounded-xl border border-border/70 bg-white p-2.5 text-xs"
                      >
                        <p className="font-medium text-foreground">
                          {tr.from_owner?.full_name ?? "-"} →{" "}
                          {tr.to_owner?.full_name ?? "-"}
                        </p>
                        {tr.reason && (
                          <p className="mt-0.5 text-muted-foreground">
                            Alasan: {tr.reason}
                          </p>
                        )}
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {formatWibDateTime(tr.transferred_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dialog Isian Wajib saat Ubah Tahap */}
      <ModalDialog
        open={Boolean(pendingStage)}
        onClose={() => !isChangingStage && setPendingStage(null)}
        title={
          pendingStage
            ? `Pindah ke Tahap ${LEAD_STAGE_META[pendingStage].label}`
            : ""
        }
        description="Lengkapi data wajib di bawah ini sebelum menyimpan perubahan tahap."
      >
        <form onSubmit={handleConfirmStageModal} className="space-y-4">
          {lead.stage === "lost" && pendingStage !== "lost" && (
            <div className="space-y-1.5">
              <Label htmlFor="reopenNote">
                Catatan Membuka Kembali Prospek Lost *
              </Label>
              <Textarea
                id="reopenNote"
                required
                placeholder="Contoh: Pelanggan menghubungi kembali dan berminat test drive."
                value={reopenNote}
                onChange={(e) => setReopenNote(e.target.value)}
              />
            </div>
          )}

          {pendingStage === "test_drive" && (
            <div className="space-y-1.5">
              <Label htmlFor="modalTdDate">Tanggal Test Drive *</Label>
              <Input
                id="modalTdDate"
                type="date"
                required
                value={testDriveDate}
                onChange={(e) => setTestDriveDate(e.target.value)}
              />
            </div>
          )}

          {pendingStage === "spk" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="modalSpkNum">Nomor SPK *</Label>
                <Input
                  id="modalSpkNum"
                  required
                  placeholder="Contoh: SPK-ALETRA-2026-001"
                  value={spkNumber}
                  onChange={(e) => setSpkNumber(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="modalSpkDate">Tanggal SPK *</Label>
                <Input
                  id="modalSpkDate"
                  type="date"
                  required
                  value={spkDate}
                  onChange={(e) => setSpkDate(e.target.value)}
                />
              </div>
            </>
          )}

          {pendingStage === "do" && (
            <div className="space-y-1.5">
              <Label htmlFor="modalDoDate">Tanggal Serah Terima (DO) *</Label>
              <Input
                id="modalDoDate"
                type="date"
                required
                value={doDate}
                onChange={(e) => setDoDate(e.target.value)}
              />
            </div>
          )}

          {pendingStage === "lost" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="modalLostReason">Alasan Lost *</Label>
                <Select
                  id="modalLostReason"
                  required
                  value={lostReasonId}
                  onChange={(e) => setLostReasonId(e.target.value)}
                >
                  {lostReasons.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="modalLostNote">Catatan Tambahan (Opsional)</Label>
                <Textarea
                  id="modalLostNote"
                  placeholder="Contoh: Menunggu cicilan rumah lunas..."
                  value={lostNote}
                  onChange={(e) => setLostNote(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isChangingStage}
              onClick={() => setPendingStage(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isChangingStage}>
              {isChangingStage ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan Tahap"
              )}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Dialog Konfirmasi Arsip */}
      <ModalDialog
        open={archiveConfirmOpen}
        onClose={() => !isArchiving && setArchiveConfirmOpen(false)}
        title={lead.is_archived ? "Pulihkan Prospek?" : "Arsipkan Prospek?"}
        description={
          lead.is_archived
            ? "Prospek akan muncul kembali di daftar aktif."
            : "Data prospek tidak dihapus permanen dan tetap dapat dilihat lewat filter arsip."
        }
      >
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isArchiving}
            onClick={() => setArchiveConfirmOpen(false)}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant={lead.is_archived ? "default" : "destructive"}
            disabled={isArchiving}
            onClick={handleToggleArchive}
          >
            {isArchiving
              ? "Memproses..."
              : lead.is_archived
                ? "Ya, Pulihkan"
                : "Ya, Arsipkan"}
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
