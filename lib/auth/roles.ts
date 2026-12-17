import type { SalesJobTitle, UserRole } from "@/types/database";

export const ALL_ROLES: UserRole[] = ["admin", "spv", "sales"];

export const MANAGER_ROLES: UserRole[] = ["admin", "spv"];

export const SALES_JOB_TITLES: SalesJobTitle[] = [
  "Sales Consultant",
  "Sales Counter",
];

export const DEFAULT_SALES_JOB_TITLE: SalesJobTitle = "Sales Consultant";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  spv: "SPV",
  sales: "Sales Consultant",
};

export const ROLE_FULL_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  spv: "Supervisor (SPV)",
  sales: "Sales",
};

export const ROLE_ORDER: Record<UserRole, number> = {
  admin: 0,
  spv: 1,
  sales: 2,
};

export function isAdminRole(role: UserRole): boolean {
  return role === "admin";
}

export function isManagerRole(role: UserRole): boolean {
  return role === "admin" || role === "spv";
}

export function getRoleHomePath(role: UserRole): string {
  return isManagerRole(role) ? "/dashboard" : "/hari-ini";
}

export function canManageUser(actorRole: UserRole, targetRole: UserRole): boolean {
  if (actorRole === "admin") return true;
  if (actorRole === "spv") return targetRole === "sales";
  return false;
}

export function getProfileRoleLabel(
  role: UserRole,
  jobTitle?: string | null
): string {
  const custom = jobTitle?.trim();
  if (role === "sales") {
    return custom || DEFAULT_SALES_JOB_TITLE;
  }
  return custom || ROLE_LABELS[role];
}

export function getProfileFullRoleLabel(
  role: UserRole,
  jobTitle?: string | null
): string {
  const custom = jobTitle?.trim();
  if (role === "sales") {
    return custom || DEFAULT_SALES_JOB_TITLE;
  }
  return custom || ROLE_FULL_LABELS[role];
}
