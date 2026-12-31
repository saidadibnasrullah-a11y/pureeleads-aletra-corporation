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
    badgeClass:
      "bg-sky-100/90 text-sky-900 dark:bg-sky-500/15 dark:text-sky-300",
    order: 1,
  },
  contacted: {
    label: "Contacted",
    badgeClass:
      "bg-cyan-100/90 text-cyan-900 dark:bg-cyan-500/15 dark:text-cyan-300",
    order: 2,
  },
  prospect: {
    label: "Prospect",
    badgeClass:
      "bg-teal-100/90 text-teal-900 dark:bg-teal-500/15 dark:text-teal-300",
    order: 3,
  },
  test_drive: {
    label: "Test Drive",
    badgeClass:
      "bg-indigo-100/90 text-indigo-900 dark:bg-indigo-500/15 dark:text-indigo-300",
    order: 4,
  },
  hot_prospect: {
    label: "Hot Prospect",
    badgeClass:
      "bg-amber-100/90 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
    order: 5,
  },
  spk: {
    label: "SPK",
    badgeClass:
      "bg-emerald-100/90 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300",
    order: 6,
  },
  do: {
    label: "DO",
    badgeClass:
      "bg-green-100/90 text-green-900 dark:bg-green-500/15 dark:text-green-300",
    order: 7,
  },
  lost: {
    label: "Lost",
    badgeClass:
      "bg-rose-100/90 text-rose-900 dark:bg-rose-500/15 dark:text-rose-300",
    order: 8,
  },
};
