import type { LeadStage } from "@/types/database";

export const SLA_LIMIT_MINUTES = 30;

export function isLeadOverdue(
  lead: {
    stage: LeadStage;
    first_contacted_at: string | null;
    created_at: string;
    is_archived?: boolean;
  },
  nowMs: number = Date.now()
): boolean {
  if (lead.is_archived) return false;
  if (lead.stage !== "new_lead" || lead.first_contacted_at !== null) {
    return false;
  }
  const elapsedMs = nowMs - new Date(lead.created_at).getTime();
  return elapsedMs > SLA_LIMIT_MINUTES * 60 * 1000;
}

export function getElapsedMinutes(
  createdAt: string,
  nowMs: number = Date.now()
): number {
  const diff = nowMs - new Date(createdAt).getTime();
  return Math.max(0, Math.floor(diff / 60000));
}

export function formatOverdueLabel(
  createdAt: string,
  nowMs: number = Date.now()
): string {
  const totalMinutes = getElapsedMinutes(createdAt, nowMs);
  if (totalMinutes < 120) {
    return `Terlambat ${totalMinutes} menit`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0
    ? `Terlambat ${hours} jam ${mins} menit`
    : `Terlambat ${hours} jam`;
}

export function getCurrentWibMonth(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
}

export function getWibMonthRange(monthStr: string): {
  month: string;
  monthDate: string;
  startDate: string;
  endDate: string;
  startIso: string;
  endIso: string;
  label: string;
} {
  const valid = /^\d{4}-\d{2}$/.test(monthStr)
    ? monthStr
    : getCurrentWibMonth();
  const [yearStr, monStr] = valid.split("-");
  const year = Number(yearStr);
  const monthNum = Number(monStr);
  const lastDay = new Date(Date.UTC(year, monthNum, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, "0");

  const startDate = `${year}-${pad(monthNum)}-01`;
  const endDate = `${year}-${pad(monthNum)}-${pad(lastDay)}`;

  const label = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    month: "long",
    year: "numeric",
  }).format(new Date(`${startDate}T00:00:00+07:00`));

  return {
    month: `${year}-${pad(monthNum)}`,
    monthDate: startDate,
    startDate,
    endDate,
    startIso: `${startDate}T00:00:00+07:00`,
    endIso: `${endDate}T23:59:59.999+07:00`,
    label,
  };
}
