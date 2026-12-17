import { Users } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import { TimClient, type TeamMemberRow } from "@/components/team/tim-client";
import { isAdminRole, MANAGER_ROLES, ROLE_ORDER } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export default async function TimPage() {
  const currentProfile = await requireProfile(MANAGER_ROLES);
  const supabase = await createClient();

  const isAdmin = isAdminRole(currentProfile.role);

  let profilesQuery = supabase
    .from("profiles")
    .select("id, full_name, username, role, job_title, is_active")
    .order("full_name", { ascending: true });

  if (!isAdmin) {
    profilesQuery = profilesQuery.neq("role", "admin");
  }

  const [profilesRes, activeLeadsRes] = await Promise.all([
    profilesQuery,
    supabase
      .from("leads")
      .select("owner_id")
      .eq("is_archived", false)
      .not("stage", "in", "(do,lost)"),
  ]);

  const countMap = new Map<string, number>();
  for (const row of activeLeadsRes.data ?? []) {
    countMap.set(row.owner_id, (countMap.get(row.owner_id) ?? 0) + 1);
  }

  const members: TeamMemberRow[] = (
    (profilesRes.data ?? []) as Array<
      Pick<Profile, "id" | "full_name" | "username" | "role" | "job_title" | "is_active">
    >
  )
    .map((p) => ({
      ...p,
      activeLeadCount: countMap.get(p.id) ?? 0,
    }))
    .sort((a, b) => {
      const roleDiff = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
      if (roleDiff !== 0) return roleDiff;
      return a.full_name.localeCompare(b.full_name, "id-ID");
    });

  return (
    <div className="space-y-5">
      <PageHero
        icon={<Users className="h-5 w-5" />}
        title={isAdmin ? "Kelola Tim & Akun" : "Kelola Tim Sales"}
        badge={`${members.length} Akun`}
        description={
          isAdmin
            ? "Buat akun Admin, SPV, atau Sales, ubah nama dan peran, atur ulang kata sandi, atau nonaktifkan akun."
            : "Buat akun Sales baru, ubah nama dan keterangan jabatan, atau atur ulang kata sandi akun Sales."
        }
      />

      <TimClient
        members={members}
        currentUserId={currentProfile.id}
        currentUserRole={currentProfile.role}
      />
    </div>
  );
}
