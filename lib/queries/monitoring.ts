import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getCurrentWibMonth, getWibMonthRange, SLA_LIMIT_MINUTES } from "@/lib/utils/sla";
import { LEAD_STAGE_META, type LeadStage } from "@/types/database";
import { LEAD_STAGES } from "@/lib/validators/leads";

export interface DashboardFilterInput {
  mode?: string;
  month?: string;
  dateFrom?: string;
  dateTo?: string;
}

export type DashboardSummaryCategory =
  | "total-leads"
  | "total-prospek"
  | "test-drive"
  | "spk"
  | "do"
  | "lost";

export const DASHBOARD_SUMMARY_CATEGORY_STAGE: Record<
  DashboardSummaryCategory,
  LeadStage[] | null
> = {
  "total-leads": null,
  "total-prospek": ["prospect", "hot_prospect"],
  "test-drive": ["test_drive"],
  spk: ["spk"],
  do: ["do"],
  lost: ["lost"],
};

export interface DashboardSummaryLeadItem {
  id: string;
  customer_name: string;
  phone_normalized: string;
  stage: LeadStage;
  created_at: string;
  first_contacted_at: string | null;
  next_followup_date: string | null;
  test_drive_date: string | null;
  spk_number: string | null;
  spk_date: string | null;
  do_date: string | null;
  lost_note: string | null;
  notes: string | null;
  source_name: string;
  car_model_name: string;
  owner_id: string;
  owner_name: string;
  owner_role: "admin" | "spv" | "sales";
  owner_job_title: string | null;
  lost_reason_name: string | null;
}

export interface OverdueLeadItem {
  id: string;
  customer_name: string;
  phone_normalized: string;
  created_at: string;
  car_model_name: string;
  owner_name: string;
}

export interface SalesRaporRow {
  salesId: string;
  fullName: string;
  username: string;
  jobTitle: string | null;
  isActive: boolean;
  totalLeads: number;
  stageCounts: Record<LeadStage, number>;
  spkMonthCount: number;
  doMonthCount: number;
  targetDo: number;
  targetSpk: number;
  doAchievementPct: number;
  avgResponseMinutes: number | null;
  lateCount: number;
  stageUpdateCount: number;
  followupScheduledCount: number;
  sourceBreakdown: Array<{ name: string; count: number }>;
}

function getWibDayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function formatShortWibDay(ymd: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
  }).format(new Date(`${ymd}T00:00:00+07:00`));
}

function resolveDashboardPeriod(input: DashboardFilterInput) {
  const mode: "month" | "range" = input.mode === "range" ? "range" : "month";
  const currentMonth = getCurrentWibMonth();
  const selectedMonth =
    input.month && /^\d{4}-\d{2}$/.test(input.month)
      ? input.month
      : currentMonth;
  const monthInfo = getWibMonthRange(selectedMonth);

  let startDate = monthInfo.startDate;
  let endDate = monthInfo.endDate;
  let periodLabel = monthInfo.label;

  if (
    mode === "range" &&
    input.dateFrom &&
    input.dateTo &&
    /^\d{4}-\d{2}-\d{2}$/.test(input.dateFrom) &&
    /^\d{4}-\d{2}-\d{2}$/.test(input.dateTo) &&
    input.dateFrom <= input.dateTo
  ) {
    startDate = input.dateFrom;
    endDate = input.dateTo;
    periodLabel = `${formatShortWibDay(startDate)} – ${formatShortWibDay(endDate)}`;
  }

  return {
    mode,
    month: selectedMonth,
    dateFrom: startDate,
    dateTo: endDate,
    periodLabel,
    startIso: `${startDate}T00:00:00+07:00`,
    endIso: `${endDate}T23:59:59.999+07:00`,
  };
}

export async function getDashboardSummaryCategoryData(
  category: DashboardSummaryCategory,
  input: DashboardFilterInput
) {
  const supabase = await createClient();
  const period = resolveDashboardPeriod(input);
  const stageFilter = DASHBOARD_SUMMARY_CATEGORY_STAGE[category];

  let query = supabase
    .from("leads")
    .select(
      `
      id,
      customer_name,
      phone_normalized,
      stage,
      created_at,
      first_contacted_at,
      next_followup_date,
      test_drive_date,
      spk_number,
      spk_date,
      do_date,
      lost_note,
      notes,
      owner_id,
      source:lead_sources!leads_source_id_fkey(name),
      car_model:car_models!leads_car_model_id_fkey(name),
      owner:profiles!leads_owner_id_fkey(id, full_name, role, job_title),
      lost_reason:lost_reasons!leads_lost_reason_id_fkey(name)
    `
    )
    .eq("is_archived", false)
    .gte("created_at", period.startIso)
    .lte("created_at", period.endIso)
    .order("created_at", { ascending: false });

  if (stageFilter && stageFilter.length > 0) {
    query = query.in("stage", stageFilter);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Gagal memuat ringkasan prospek: ${error.message}`);
  }

  const rawLeads = (data ?? []) as unknown as Array<{
    id: string;
    customer_name: string;
    phone_normalized: string;
    stage: LeadStage;
    created_at: string;
    first_contacted_at: string | null;
    next_followup_date: string | null;
    test_drive_date: string | null;
    spk_number: string | null;
    spk_date: string | null;
    do_date: string | null;
    lost_note: string | null;
    notes: string | null;
    owner_id: string;
    source: { name: string } | null;
    car_model: { name: string } | null;
    owner: {
      id: string;
      full_name: string;
      role: "admin" | "spv" | "sales";
      job_title: string | null;
    } | null;
    lost_reason: { name: string } | null;
  }>;

  const salesCountMap = new Map<string, { id: string; name: string; count: number }>();
  const modelCountMap = new Map<string, number>();

  const leads: DashboardSummaryLeadItem[] = rawLeads.map((item) => {
    const ownerName = item.owner?.full_name ?? "-";
    const carModelName = item.car_model?.name ?? "-";

    const prevSales = salesCountMap.get(item.owner_id);
    if (prevSales) {
      prevSales.count += 1;
    } else {
      salesCountMap.set(item.owner_id, {
        id: item.owner_id,
        name: ownerName,
        count: 1,
      });
    }

    modelCountMap.set(carModelName, (modelCountMap.get(carModelName) ?? 0) + 1);

    return {
      id: item.id,
      customer_name: item.customer_name,
      phone_normalized: item.phone_normalized,
      stage: item.stage,
      created_at: item.created_at,
      first_contacted_at: item.first_contacted_at,
      next_followup_date: item.next_followup_date,
      test_drive_date: item.test_drive_date,
      spk_number: item.spk_number,
      spk_date: item.spk_date,
      do_date: item.do_date,
      lost_note: item.lost_note,
      notes: item.notes,
      source_name: item.source?.name ?? "-",
      car_model_name: carModelName,
      owner_id: item.owner_id,
      owner_name: ownerName,
      owner_role: item.owner?.role ?? "sales",
      owner_job_title: item.owner?.job_title ?? null,
      lost_reason_name: item.lost_reason?.name ?? null,
    };
  });

  const salesBreakdown = Array.from(salesCountMap.values()).sort(
    (a, b) => b.count - a.count
  );
  const modelBreakdown = Array.from(modelCountMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    filter: {
      mode: period.mode,
      month: period.month,
      dateFrom: period.dateFrom,
      dateTo: period.dateTo,
      periodLabel: period.periodLabel,
    },
    leads,
    salesBreakdown,
    modelBreakdown,
  };
}

export async function getSpvDashboardData(input: DashboardFilterInput) {
  const supabase = await createClient();
  const period = resolveDashboardPeriod(input);
  const { mode, month: selectedMonth, dateFrom: startDate, dateTo: endDate, periodLabel, startIso, endIso } = period;
  const targetMonthKey = `${startDate.slice(0, 7)}-01`;
  const targetMonthRange = getWibMonthRange(startDate.slice(0, 7));

  const [periodLeadsRes, uncontactedNewRes, targetsRes, monthDoRes, monthSpkRes] =
    await Promise.all([
      supabase
        .from("leads")
        .select(
          `
          id,
          stage,
          created_at,
          first_contacted_at,
          source:lead_sources!leads_source_id_fkey(name),
          lost_reason:lost_reasons!leads_lost_reason_id_fkey(name)
        `
        )
        .eq("is_archived", false)
        .gte("created_at", startIso)
        .lte("created_at", endIso),
      supabase
        .from("leads")
        .select(
          `
          id,
          customer_name,
          phone_normalized,
          created_at,
          car_model:car_models!leads_car_model_id_fkey(name),
          owner:profiles!leads_owner_id_fkey(full_name)
        `
        )
        .eq("is_archived", false)
        .eq("stage", "new_lead")
        .is("first_contacted_at", null)
        .order("created_at", { ascending: true }),
      supabase
        .from("monthly_targets")
        .select("target_do, target_spk")
        .eq("month", targetMonthKey),
      supabase
        .from("leads")
        .select("id")
        .eq("is_archived", false)
        .eq("stage", "do")
        .gte("do_date", targetMonthRange.startDate)
        .lte("do_date", targetMonthRange.endDate),
      supabase
        .from("leads")
        .select("id")
        .eq("is_archived", false)
        .in("stage", ["spk", "do"])
        .gte("spk_date", targetMonthRange.startDate)
        .lte("spk_date", targetMonthRange.endDate),
    ]);

  const periodLeads = (periodLeadsRes.data ?? []) as unknown as Array<{
    id: string;
    stage: LeadStage;
    created_at: string;
    first_contacted_at: string | null;
    source: { name: string } | null;
    lost_reason: { name: string } | null;
  }>;

  const stageCounts: Record<LeadStage, number> = {
    new_lead: 0,
    contacted: 0,
    prospect: 0,
    test_drive: 0,
    hot_prospect: 0,
    spk: 0,
    do: 0,
    lost: 0,
  };

  const sourceMap = new Map<string, number>();
  const lostMap = new Map<string, number>();
  const dayMap = new Map<string, number>();

  for (const lead of periodLeads) {
    stageCounts[lead.stage] = (stageCounts[lead.stage] ?? 0) + 1;

    const srcName = lead.source?.name ?? "Lainnya";
    sourceMap.set(srcName, (sourceMap.get(srcName) ?? 0) + 1);

    if (lead.stage === "lost") {
      const reasonName = lead.lost_reason?.name ?? "Lainnya";
      lostMap.set(reasonName, (lostMap.get(reasonName) ?? 0) + 1);
    }

    const dayKey = getWibDayKey(lead.created_at);
    dayMap.set(dayKey, (dayMap.get(dayKey) ?? 0) + 1);
  }

  // Bangun seri tren harian lengkap untuk rentang hingga 45 hari; jika > 45 hari kelompokkan per minggu
  const trendData: Array<{ label: string; total: number }> = [];
  const startMs = new Date(`${startDate}T00:00:00Z`).getTime();
  const endMs = new Date(`${endDate}T00:00:00Z`).getTime();
  const totalDays = Math.floor((endMs - startMs) / 86400000) + 1;

  if (totalDays <= 45) {
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(startMs + i * 86400000);
      const ymd = d.toISOString().slice(0, 10);
      trendData.push({
        label: formatShortWibDay(ymd),
        total: dayMap.get(ymd) ?? 0,
      });
    }
  } else {
    let weekSum = 0;
    let weekStart = startDate;
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(startMs + i * 86400000);
      const ymd = d.toISOString().slice(0, 10);
      if (i % 7 === 0) {
        weekStart = ymd;
        weekSum = 0;
      }
      weekSum += dayMap.get(ymd) ?? 0;
      if (i % 7 === 6 || i === totalDays - 1) {
        trendData.push({
          label: formatShortWibDay(weekStart),
          total: weekSum,
        });
      }
    }
  }

  const nowMs = Date.now();
  const uncontactedNewLeads = (uncontactedNewRes.data ?? []) as unknown as Array<{
    id: string;
    customer_name: string;
    phone_normalized: string;
    created_at: string;
    car_model: { name: string } | null;
    owner: { full_name: string } | null;
  }>;

  const overdueLeads: OverdueLeadItem[] = uncontactedNewLeads
    .filter((l) => nowMs - new Date(l.created_at).getTime() > SLA_LIMIT_MINUTES * 60000)
    .map((l) => ({
      id: l.id,
      customer_name: l.customer_name,
      phone_normalized: l.phone_normalized,
      created_at: l.created_at,
      car_model_name: l.car_model?.name ?? "-",
      owner_name: l.owner?.full_name ?? "-",
    }));

  const targetRows = (targetsRes.data ?? []) as Array<{
    target_do: number;
    target_spk: number;
  }>;
  const teamTargetDo = targetRows.reduce((sum, r) => sum + r.target_do, 0);
  const teamTargetSpk = targetRows.reduce((sum, r) => sum + r.target_spk, 0);
  const teamActualDo = (monthDoRes.data ?? []).length;
  const teamActualSpk = (monthSpkRes.data ?? []).length;

  return {
    filter: {
      mode,
      month: selectedMonth,
      dateFrom: startDate,
      dateTo: endDate,
      periodLabel,
    },
    summary: {
      totalLeads: periodLeads.length,
      totalProspek: stageCounts.prospect + stageCounts.hot_prospect,
      testDrive: stageCounts.test_drive,
      spk: stageCounts.spk,
      do: stageCounts.do,
      lost: stageCounts.lost,
    },
    teamTarget: {
      monthLabel: targetMonthRange.label,
      targetDo: teamTargetDo,
      actualDo: teamActualDo,
      targetSpk: teamTargetSpk,
      actualSpk: teamActualSpk,
      pctDo: teamTargetDo > 0 ? Math.round((teamActualDo / teamTargetDo) * 100) : 0,
    },
    charts: {
      byStage: LEAD_STAGES.map((st) => ({
        stage: LEAD_STAGE_META[st].label,
        total: stageCounts[st],
      })),
      bySource: Array.from(sourceMap.entries())
        .map(([name, total]) => ({ name, total }))
        .sort((a, b) => b.total - a.total),
      trend: trendData,
      lostReasons: Array.from(lostMap.entries())
        .map(([name, total]) => ({ name, total }))
        .sort((a, b) => b.total - a.total),
    },
    overdueLeads,
  };
}

export async function getMonthlyTargetsData(monthInput?: string) {
  const supabase = await createClient();
  const range = getWibMonthRange(monthInput ?? getCurrentWibMonth());

  const [salesRes, targetsRes, doRes, spkRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, username, role, job_title, is_active")
      .eq("role", "sales")
      .order("full_name", { ascending: true }),
    supabase
      .from("monthly_targets")
      .select("sales_id, target_do, target_spk")
      .eq("month", range.monthDate),
    supabase
      .from("leads")
      .select("owner_id")
      .eq("is_archived", false)
      .eq("stage", "do")
      .gte("do_date", range.startDate)
      .lte("do_date", range.endDate),
    supabase
      .from("leads")
      .select("owner_id")
      .eq("is_archived", false)
      .in("stage", ["spk", "do"])
      .gte("spk_date", range.startDate)
      .lte("spk_date", range.endDate),
  ]);

  const targetBySales = new Map<string, { target_do: number; target_spk: number }>();
  for (const t of targetsRes.data ?? []) {
    targetBySales.set(t.sales_id, {
      target_do: t.target_do,
      target_spk: t.target_spk,
    });
  }

  const doMap = new Map<string, number>();
  for (const row of doRes.data ?? []) {
    doMap.set(row.owner_id, (doMap.get(row.owner_id) ?? 0) + 1);
  }

  const spkMap = new Map<string, number>();
  for (const row of spkRes.data ?? []) {
    spkMap.set(row.owner_id, (spkMap.get(row.owner_id) ?? 0) + 1);
  }

  const rows = (salesRes.data ?? [])
    .filter((s) => s.is_active || targetBySales.has(s.id) || (doMap.get(s.id) ?? 0) > 0)
    .map((s) => {
      const target = targetBySales.get(s.id) ?? { target_do: 0, target_spk: 0 };
      const actualDo = doMap.get(s.id) ?? 0;
      const actualSpk = spkMap.get(s.id) ?? 0;
      return {
        salesId: s.id,
        fullName: s.full_name,
        username: s.username,
        jobTitle: s.job_title ?? null,
        isActive: s.is_active,
        targetDo: target.target_do,
        targetSpk: target.target_spk,
        actualDo,
        actualSpk,
        pctDo:
          target.target_do > 0
            ? Math.round((actualDo / target.target_do) * 100)
            : 0,
      };
    });

  return { range, rows };
}

export async function getSalesOwnTargetData(salesId: string, monthInput?: string) {
  const supabase = await createClient();
  const range = getWibMonthRange(monthInput ?? getCurrentWibMonth());

  const [targetRes, doRes, spkRes, periodLeadsRes] = await Promise.all([
    supabase
      .from("monthly_targets")
      .select("target_do, target_spk")
      .eq("sales_id", salesId)
      .eq("month", range.monthDate)
      .maybeSingle(),
    supabase
      .from("leads")
      .select("id, customer_name, do_date, car_model:car_models!leads_car_model_id_fkey(name)")
      .eq("owner_id", salesId)
      .eq("is_archived", false)
      .eq("stage", "do")
      .gte("do_date", range.startDate)
      .lte("do_date", range.endDate)
      .order("do_date", { ascending: false }),
    supabase
      .from("leads")
      .select("id, customer_name, spk_number, spk_date, stage")
      .eq("owner_id", salesId)
      .eq("is_archived", false)
      .in("stage", ["spk", "do"])
      .gte("spk_date", range.startDate)
      .lte("spk_date", range.endDate)
      .order("spk_date", { ascending: false }),
    supabase
      .from("leads")
      .select("id, stage")
      .eq("owner_id", salesId)
      .eq("is_archived", false)
      .gte("created_at", range.startIso)
      .lte("created_at", range.endIso),
  ]);

  const targetDo = targetRes.data?.target_do ?? 0;
  const targetSpk = targetRes.data?.target_spk ?? 0;
  const actualDo = (doRes.data ?? []).length;
  const actualSpk = (spkRes.data ?? []).length;

  return {
    range,
    targetDo,
    targetSpk,
    actualDo,
    actualSpk,
    pctDo: targetDo > 0 ? Math.round((actualDo / targetDo) * 100) : 0,
    pctSpk: targetSpk > 0 ? Math.round((actualSpk / targetSpk) * 100) : 0,
    totalLeadsMonth: (periodLeadsRes.data ?? []).length,
    doList: (doRes.data ?? []) as unknown as Array<{
      id: string;
      customer_name: string;
      do_date: string | null;
      car_model: { name: string } | null;
    }>,
    spkList: (spkRes.data ?? []) as Array<{
      id: string;
      customer_name: string;
      spk_number: string | null;
      spk_date: string | null;
      stage: LeadStage;
    }>,
  };
}

export async function getRaporSalesData(monthInput?: string) {
  const supabase = await createClient();
  const range = getWibMonthRange(monthInput ?? getCurrentWibMonth());
  const nowMs = Date.now();

  const [salesRes, periodLeadsRes, targetsRes, doMonthRes, spkMonthRes, historyRes, activeFollowupsRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, username, job_title, is_active")
        .eq("role", "sales")
        .order("full_name", { ascending: true }),
      supabase
        .from("leads")
        .select(
          `
          id,
          owner_id,
          stage,
          created_at,
          first_contacted_at,
          source:lead_sources!leads_source_id_fkey(name)
        `
        )
        .eq("is_archived", false)
        .gte("created_at", range.startIso)
        .lte("created_at", range.endIso),
      supabase
        .from("monthly_targets")
        .select("sales_id, target_do, target_spk")
        .eq("month", range.monthDate),
      supabase
        .from("leads")
        .select("owner_id")
        .eq("is_archived", false)
        .eq("stage", "do")
        .gte("do_date", range.startDate)
        .lte("do_date", range.endDate),
      supabase
        .from("leads")
        .select("owner_id")
        .eq("is_archived", false)
        .in("stage", ["spk", "do"])
        .gte("spk_date", range.startDate)
        .lte("spk_date", range.endDate),
      supabase
        .from("lead_stage_history")
        .select("changed_by, from_stage")
        .gte("changed_at", range.startIso)
        .lte("changed_at", range.endIso)
        .not("from_stage", "is", null),
      supabase
        .from("leads")
        .select("owner_id")
        .eq("is_archived", false)
        .not("next_followup_date", "is", null)
        .not("stage", "in", "(do,lost)"),
    ]);

  const periodLeads = (periodLeadsRes.data ?? []) as unknown as Array<{
    id: string;
    owner_id: string;
    stage: LeadStage;
    created_at: string;
    first_contacted_at: string | null;
    source: { name: string } | null;
  }>;

  const targetsMap = new Map<string, { target_do: number; target_spk: number }>();
  for (const t of targetsRes.data ?? []) {
    targetsMap.set(t.sales_id, { target_do: t.target_do, target_spk: t.target_spk });
  }

  const doMonthMap = new Map<string, number>();
  for (const r of doMonthRes.data ?? []) {
    doMonthMap.set(r.owner_id, (doMonthMap.get(r.owner_id) ?? 0) + 1);
  }

  const spkMonthMap = new Map<string, number>();
  for (const r of spkMonthRes.data ?? []) {
    spkMonthMap.set(r.owner_id, (spkMonthMap.get(r.owner_id) ?? 0) + 1);
  }

  const stageUpdateMap = new Map<string, number>();
  for (const h of historyRes.data ?? []) {
    if (h.changed_by) {
      stageUpdateMap.set(h.changed_by, (stageUpdateMap.get(h.changed_by) ?? 0) + 1);
    }
  }

  const followupMap = new Map<string, number>();
  for (const f of activeFollowupsRes.data ?? []) {
    followupMap.set(f.owner_id, (followupMap.get(f.owner_id) ?? 0) + 1);
  }

  const rows: SalesRaporRow[] = [];

  for (const s of salesRes.data ?? []) {
    const ownedLeads = periodLeads.filter((l) => l.owner_id === s.id);
    const t = targetsMap.get(s.id) ?? { target_do: 0, target_spk: 0 };
    const doMonthCount = doMonthMap.get(s.id) ?? 0;
    const spkMonthCount = spkMonthMap.get(s.id) ?? 0;

    if (!s.is_active && ownedLeads.length === 0 && doMonthCount === 0 && t.target_do === 0) {
      continue;
    }

    const stageCounts: Record<LeadStage, number> = {
      new_lead: 0,
      contacted: 0,
      prospect: 0,
      test_drive: 0,
      hot_prospect: 0,
      spk: 0,
      do: 0,
      lost: 0,
    };

    const sourceMap = new Map<string, number>();
    let responseSum = 0;
    let responseCount = 0;
    let lateCount = 0;

    for (const l of ownedLeads) {
      stageCounts[l.stage] = (stageCounts[l.stage] ?? 0) + 1;

      const src = l.source?.name ?? "Lainnya";
      sourceMap.set(src, (sourceMap.get(src) ?? 0) + 1);

      const createdMs = new Date(l.created_at).getTime();
      if (l.first_contacted_at) {
        const diffMs = new Date(l.first_contacted_at).getTime() - createdMs;
        const mins = Math.max(0, Math.round(diffMs / 60000));
        responseSum += mins;
        responseCount += 1;
        if (diffMs > SLA_LIMIT_MINUTES * 60000) {
          lateCount += 1;
        }
      } else if (l.stage === "new_lead" && nowMs - createdMs > SLA_LIMIT_MINUTES * 60000) {
        lateCount += 1;
      }
    }

    rows.push({
      salesId: s.id,
      fullName: s.full_name,
      username: s.username,
      jobTitle: s.job_title ?? null,
      isActive: s.is_active,
      totalLeads: ownedLeads.length,
      stageCounts,
      spkMonthCount,
      doMonthCount,
      targetDo: t.target_do,
      targetSpk: t.target_spk,
      doAchievementPct:
        t.target_do > 0 ? Math.round((doMonthCount / t.target_do) * 100) : 0,
      avgResponseMinutes:
        responseCount > 0 ? Math.round(responseSum / responseCount) : null,
      lateCount,
      stageUpdateCount: stageUpdateMap.get(s.id) ?? 0,
      followupScheduledCount: followupMap.get(s.id) ?? 0,
      sourceBreakdown: Array.from(sourceMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
    });
  }

  return { range, rows };
}
