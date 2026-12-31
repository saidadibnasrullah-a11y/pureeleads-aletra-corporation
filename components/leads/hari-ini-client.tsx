"use client";

import {
  AlertCircle,
  CalendarClock,
  CalendarX2,
  CheckCircle2,
  ChevronRight,
  Clock,
  MessageCircle,
  PhoneCall,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { markLeadContactedAction } from "@/app/actions/leads";
import { AutoRefresh } from "@/components/layout/auto-refresh";
import { StageBadge } from "@/components/leads/stage-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { LeadListItem } from "@/lib/queries/leads";
import { formatWibDate, formatWibDateTime, getTodayWibIso } from "@/lib/utils/date";
import { toWhatsAppUrl } from "@/lib/utils/phone";
import {
  formatOverdueLabel,
  formatRemainingSlaLabel,
  isLeadOverdue,
} from "@/lib/utils/sla";

export function HariIniClient({ leads }: { leads: LeadListItem[] }) {
  const router = useRouter();
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const todayWib = getTodayWibIso();

  // (a) Terlambat merah (> 1 hari belum dihubungi), urut terlama dahulu
  const overdueLeads = leads
    .filter((l) => isLeadOverdue(l, nowMs))
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

  const overdueIdSet = new Set(overdueLeads.map((l) => l.id));

  // New lead yang masih <= 1 hari (info pengingat cepat agar tidak sampai terlambat)
  const freshNewLeads = leads.filter(
    (l) =>
      l.stage === "new_lead" &&
      l.first_contacted_at === null &&
      !overdueIdSet.has(l.id)
  );

  const activeFollowupEligible = (l: LeadListItem) =>
    !overdueIdSet.has(l.id) && l.stage !== "do" && l.stage !== "lost";

  // (b) Follow-up hari ini
  const dueTodayLeads = leads.filter(
    (l) => activeFollowupEligible(l) && l.next_followup_date === todayWib
  );

  // (c) Follow-up terlewat
  const missedFollowupLeads = leads
    .filter(
      (l) =>
        activeFollowupEligible(l) &&
        Boolean(l.next_followup_date) &&
        (l.next_followup_date as string) < todayWib
    )
    .sort((a, b) =>
      (a.next_followup_date ?? "").localeCompare(b.next_followup_date ?? "")
    );

  const handleMarkContacted = (leadId: string) => {
    setPendingId(leadId);
    startTransition(async () => {
      const res = await markLeadContactedAction(leadId);
      setPendingId(null);
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const renderLeadCard = (
    lead: LeadListItem,
    variant: "overdue" | "today" | "missed" | "fresh"
  ) => {
    return (
      <Card
        key={lead.id}
        className={
          variant === "overdue"
            ? "border-rose-300/80 bg-rose-50/55 shadow-sm dark:border-rose-500/30 dark:bg-rose-500/[0.08]"
            : variant === "missed"
              ? "border-amber-200/80 bg-amber-50/45 dark:border-amber-500/25 dark:bg-amber-500/[0.07]"
              : ""
        }
      >
        <CardContent className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                href={`/prospek/${lead.id}`}
                className="block truncate text-base font-bold text-foreground hover:text-teal-700"
              >
                {lead.customer_name}
              </Link>
              <p className="text-sm text-muted-foreground">
                {lead.phone_normalized} · {lead.car_model?.name ?? "-"}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              {variant === "overdue" && (
                <Badge
                  variant="danger"
                  className="gap-1 border-red-500 bg-red-600 text-white"
                >
                  <AlertCircle className="h-3 w-3" />
                  {formatOverdueLabel(lead.created_at, nowMs)}
                </Badge>
              )}
              {variant === "fresh" && (
                <Badge className="border-sky-300 bg-sky-100 text-sky-900">
                  Baru · sisa {formatRemainingSlaLabel(lead.created_at, nowMs)}
                </Badge>
              )}
              <StageBadge stage={lead.stage} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>Sumber: {lead.source?.name ?? "-"}</span>
            <span>Masuk: {formatWibDateTime(lead.created_at)}</span>
            {lead.next_followup_date && (
              <span
                className={
                  variant === "missed"
                    ? "font-semibold text-amber-800"
                    : "font-medium text-teal-700"
                }
              >
                Jadwal follow-up: {formatWibDate(lead.next_followup_date)}
              </span>
            )}
          </div>

          {lead.notes && (
            <p className="line-clamp-2 rounded-lg bg-white/80 px-3 py-2 text-xs text-foreground/85">
              {lead.notes}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <a
              href={toWhatsAppUrl(lead.phone_normalized)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 sm:flex-1"
            >
              <MessageCircle className="h-5 w-5" />
              Hubungi via WhatsApp
            </a>

            <div
              className={
                lead.stage === "new_lead"
                  ? "grid grid-cols-2 gap-2 sm:flex sm:shrink-0"
                  : "flex sm:shrink-0"
              }
            >
              {lead.stage === "new_lead" && (
                <Button
                  type="button"
                  variant="secondary"
                  size="default"
                  disabled={isPending && pendingId === lead.id}
                  onClick={() => handleMarkContacted(lead.id)}
                  className="w-full sm:min-h-[46px] sm:w-auto"
                >
                  <PhoneCall className="h-4 w-4" />
                  <span className="truncate">
                    {isPending && pendingId === lead.id
                      ? "Menyimpan..."
                      : "Sudah Dihubungi"}
                  </span>
                </Button>
              )}

              <Link href={`/prospek/${lead.id}`} className="w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  className="w-full sm:min-h-[46px]"
                >
                  Detail
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const totalQueue =
    overdueLeads.length + dueTodayLeads.length + missedFollowupLeads.length;

  return (
    <div className="space-y-6">
      <AutoRefresh intervalMs={60_000} />

      {/* Ringkasan 3 Antrean Utama */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div
          className={`rounded-2xl border border-t-4 p-3 shadow-sm sm:p-4 ${
            overdueLeads.length > 0
              ? "border-red-200 border-t-red-500 bg-red-50/90 text-red-900"
              : "border-slate-200 border-t-slate-400 bg-white text-slate-900"
          }`}
        >
          <p className="truncate text-[10px] font-bold uppercase tracking-wide text-slate-600 sm:text-xs">
            Terlambat
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums sm:text-3xl">
            {overdueLeads.length}
          </p>
        </div>
        <div className="rounded-2xl border border-teal-200 border-t-4 border-t-teal-500 bg-white p-3 text-teal-950 shadow-sm sm:p-4">
          <p className="truncate text-[10px] font-bold uppercase tracking-wide text-teal-700 sm:text-xs">
            Hari Ini
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums sm:text-3xl">
            {dueTodayLeads.length}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 border-t-4 border-t-amber-500 bg-white p-3 text-amber-950 shadow-sm sm:p-4">
          <p className="truncate text-[10px] font-bold uppercase tracking-wide text-amber-700 sm:text-xs">
            Terlewat
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums sm:text-3xl">
            {missedFollowupLeads.length}
          </p>
        </div>
      </div>

      {/* Bagian (a): Terlambat Merah (> 1 hari) */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-red-600" />
          <h2 className="text-lg font-bold text-red-700">
            1. Terlambat (&gt; 1 Hari Belum Dihubungi)
          </h2>
        </div>
        {overdueLeads.length === 0 ? (
          <Card className="border-emerald-200 bg-emerald-50/40">
            <CardContent className="flex items-center gap-2.5 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>Tidak ada prospek baru yang terlambat saat ini.</span>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {overdueLeads.map((lead) => renderLeadCard(lead, "overdue"))}
          </div>
        )}
      </section>

      {/* Bagian (b): Follow-up Hari Ini */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-teal-700" />
          <h2 className="text-lg font-bold text-foreground">
            2. Follow-up Hari Ini ({formatWibDate(todayWib)})
          </h2>
        </div>
        {dueTodayLeads.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-4 text-sm text-muted-foreground">
              Tidak ada jadwal follow-up khusus untuk hari ini.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {dueTodayLeads.map((lead) => renderLeadCard(lead, "today"))}
          </div>
        )}
      </section>

      {/* Bagian (c): Follow-up Terlewat */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <CalendarX2 className="h-5 w-5 text-amber-700" />
          <h2 className="text-lg font-bold text-foreground">
            3. Follow-up yang Terlewat
          </h2>
        </div>
        {missedFollowupLeads.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-4 text-sm text-muted-foreground">
              Tidak ada jadwal follow-up yang terlewat.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {missedFollowupLeads.map((lead) => renderLeadCard(lead, "missed"))}
          </div>
        )}
      </section>

      {/* Info New Lead baru (<= 1 hari) jika ada */}
      {freshNewLeads.length > 0 && (
        <section className="space-y-3 border-t border-border pt-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-sky-700" />
            <h2 className="text-base font-bold text-foreground">
              Prospek Baru Menunggu Kontak Pertama (&le; 1 Hari)
            </h2>
          </div>
          <div className="space-y-3">
            {freshNewLeads.map((lead) => renderLeadCard(lead, "fresh"))}
          </div>
        </section>
      )}

      {totalQueue === 0 && freshNewLeads.length === 0 && (
        <Card className="border-dashed border-teal-200 bg-teal-50/30">
          <CardContent className="flex flex-col items-center py-8 text-center">
            <CheckCircle2 className="h-8 w-8 text-teal-600" />
            <p className="mt-2 font-semibold text-foreground">
              Semua prioritas hari ini sudah tertangani!
            </p>
            <Link href="/prospek/baru" className="mt-3">
              <Button size="sm">Catat Prospek Baru</Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
