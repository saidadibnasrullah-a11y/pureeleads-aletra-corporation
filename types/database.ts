export type UserRole = "admin" | "spv" | "sales";

export type SalesJobTitle = "Sales Consultant" | "Sales Counter";

export type LeadStage =
  | "new_lead"
  | "contacted"
  | "prospect"
  | "test_drive"
  | "hot_prospect"
  | "spk"
  | "do"
  | "lost";

export interface Profile {
  id: string;
  full_name: string;
  username: string;
  role: UserRole;
  job_title: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CarModel {
  id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface LeadSource {
  id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface LostReason {
  id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Lead {
  id: string;
  customer_name: string;
  phone_raw: string;
  phone_normalized: string;
  source_id: string;
  car_model_id: string;
  owner_id: string;
  created_by: string;
  notes: string | null;
  stage: LeadStage;
  created_at: string;
  updated_at: string;
  first_contacted_at: string | null;
  next_followup_date: string | null;
  test_drive_date: string | null;
  spk_number: string | null;
  spk_date: string | null;
  do_date: string | null;
  lost_reason_id: string | null;
  lost_note: string | null;
  is_archived: boolean;
}

export interface LeadStageHistory {
  id: string;
  lead_id: string;
  from_stage: LeadStage | null;
  to_stage: LeadStage;
  changed_by: string | null;
  changed_at: string;
}

export interface LeadTransfer {
  id: string;
  lead_id: string;
  from_owner_id: string;
  to_owner_id: string;
  transferred_by: string | null;
  transferred_at: string;
  reason: string | null;
}

export interface MonthlyTarget {
  id: string;
  sales_id: string;
  month: string;
  target_do: number;
  target_spk: number;
  created_at: string;
  updated_at: string;
}

export const LEAD_STAGE_META: Record<
  LeadStage,
  { label: string; badgeClass: string; order: number }
> = {
  new_lead: {
    label: "New Lead",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    order: 1,
  },
  contacted: {
    label: "Contacted",
    badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
    order: 2,
  },
  prospect: {
    label: "Prospect",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
    order: 3,
  },
  test_drive: {
    label: "Test Drive",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    order: 4,
  },
  hot_prospect: {
    label: "Hot Prospect",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    order: 5,
  },
  spk: {
    label: "SPK",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    order: 6,
  },
  do: {
    label: "DO",
    badgeClass: "bg-green-100 text-green-800 border-green-300",
    order: 7,
  },
  lost: {
    label: "Lost",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-300",
    order: 8,
  },
};
