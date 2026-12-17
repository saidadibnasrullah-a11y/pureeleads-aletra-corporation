import "server-only";
import { createClient } from "@/lib/supabase/server";
import type {
  CarModel,
  Lead,
  LeadSource,
  LeadStage,
  LostReason,
  Profile,
  UserRole,
} from "@/types/database";

export interface LeadListItem extends Lead {
  source: Pick<LeadSource, "id" | "name"> | null;
  car_model: Pick<CarModel, "id" | "name"> | null;
  owner: Pick<Profile, "id" | "full_name" | "username"> | null;
}

export interface LeadDetailData {
  lead: LeadListItem & {
    creator: Pick<Profile, "id" | "full_name"> | null;
    lost_reason: Pick<LostReason, "id" | "name"> | null;
  };
  history: Array<{
    id: string;
    from_stage: LeadStage | null;
    to_stage: LeadStage;
    changed_at: string;
    changer: Pick<Profile, "id" | "full_name"> | null;
  }>;
  transfers: Array<{
    id: string;
    transferred_at: string;
    reason: string | null;
    from_owner: Pick<Profile, "id" | "full_name"> | null;
    to_owner: Pick<Profile, "id" | "full_name"> | null;
    transferrer: Pick<Profile, "id" | "full_name"> | null;
  }>;
}

export interface LeadFilters {
  q?: string;
  stage?: string;
  sourceId?: string;
  carModelId?: string;
  ownerId?: string;
  dateFrom?: string;
  dateTo?: string;
  archived?: string;
}

export async function getActiveMasterOptions(viewerRole?: UserRole) {
  const supabase = await createClient();

  let teamQuery = supabase
    .from("profiles")
    .select("id, full_name, username, role, job_title, is_active")
    .eq("is_active", true)
    .order("full_name", { ascending: true });

  if (viewerRole && viewerRole !== "admin") {
    teamQuery = teamQuery.neq("role", "admin");
  }

  const [carsRes, sourcesRes, reasonsRes, teamRes] = await Promise.all([
    supabase
      .from("car_models")
      .select("id, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("lead_sources")
      .select("id, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("lost_reasons")
      .select("id, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    teamQuery,
  ]);

  return {
    carModels: (carsRes.data ?? []) as Array<Pick<CarModel, "id" | "name" | "sort_order">>,
    leadSources: (sourcesRes.data ?? []) as Array<Pick<LeadSource, "id" | "name" | "sort_order">>,
    lostReasons: (reasonsRes.data ?? []) as Array<Pick<LostReason, "id" | "name" | "sort_order">>,
    activeTeam: (teamRes.data ?? []) as Array<
      Pick<Profile, "id" | "full_name" | "username" | "role" | "job_title" | "is_active">
    >,
  };
}

export async function getLeadsList(filters: LeadFilters) {
  const supabase = await createClient();

  let query = supabase
    .from("leads")
    .select(
      `
      *,
      source:lead_sources!leads_source_id_fkey(id, name),
      car_model:car_models!leads_car_model_id_fkey(id, name),
      owner:profiles!leads_owner_id_fkey(id, full_name, username)
    `
    )
    .order("created_at", { ascending: false });

  if (filters.archived === "only") {
    query = query.eq("is_archived", true);
  } else if (filters.archived !== "all") {
    query = query.eq("is_archived", false);
  }

  if (filters.stage) {
    query = query.eq("stage", filters.stage);
  }
  if (filters.sourceId) {
    query = query.eq("source_id", filters.sourceId);
  }
  if (filters.carModelId) {
    query = query.eq("car_model_id", filters.carModelId);
  }
  if (filters.ownerId) {
    query = query.eq("owner_id", filters.ownerId);
  }
  if (filters.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(filters.dateFrom)) {
    query = query.gte("created_at", `${filters.dateFrom}T00:00:00+07:00`);
  }
  if (filters.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(filters.dateTo)) {
    query = query.lte("created_at", `${filters.dateTo}T23:59:59.999+07:00`);
  }
  if (filters.q && filters.q.trim()) {
    const term = filters.q.trim().replace(/[,%()]/g, "");
    if (term) {
      query = query.or(
        `customer_name.ilike.%${term}%,phone_raw.ilike.%${term}%,phone_normalized.ilike.%${term}%,spk_number.ilike.%${term}%`
      );
    }
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Gagal memuat daftar prospek: ${error.message}`);
  }

  return (data ?? []) as unknown as LeadListItem[];
}

export async function getLeadDetail(id: string): Promise<LeadDetailData | null> {
  const supabase = await createClient();

  const { data: lead, error } = await supabase
    .from("leads")
    .select(
      `
      *,
      source:lead_sources!leads_source_id_fkey(id, name),
      car_model:car_models!leads_car_model_id_fkey(id, name),
      owner:profiles!leads_owner_id_fkey(id, full_name, username),
      creator:profiles!leads_created_by_fkey(id, full_name),
      lost_reason:lost_reasons!leads_lost_reason_id_fkey(id, name)
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !lead) {
    return null;
  }

  const [historyRes, transfersRes] = await Promise.all([
    supabase
      .from("lead_stage_history")
      .select(
        `
        id,
        from_stage,
        to_stage,
        changed_at,
        changer:profiles!lead_stage_history_changed_by_fkey(id, full_name)
      `
      )
      .eq("lead_id", id)
      .order("changed_at", { ascending: false }),
    supabase
      .from("lead_transfers")
      .select(
        `
        id,
        transferred_at,
        reason,
        from_owner:profiles!lead_transfers_from_owner_id_fkey(id, full_name),
        to_owner:profiles!lead_transfers_to_owner_id_fkey(id, full_name),
        transferrer:profiles!lead_transfers_transferred_by_fkey(id, full_name)
      `
      )
      .eq("lead_id", id)
      .order("transferred_at", { ascending: false }),
  ]);

  return {
    lead: lead as unknown as LeadDetailData["lead"],
    history: (historyRes.data ?? []) as unknown as LeadDetailData["history"],
    transfers: (transfersRes.data ?? []) as unknown as LeadDetailData["transfers"],
  };
}

export async function getSalesOwnActiveLeads(ownerId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("leads")
    .select(
      `
      *,
      source:lead_sources!leads_source_id_fkey(id, name),
      car_model:car_models!leads_car_model_id_fkey(id, name),
      owner:profiles!leads_owner_id_fkey(id, full_name, username)
    `
    )
    .eq("owner_id", ownerId)
    .eq("is_archived", false)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat tugas hari ini: ${error.message}`);
  }

  return (data ?? []) as unknown as LeadListItem[];
}
