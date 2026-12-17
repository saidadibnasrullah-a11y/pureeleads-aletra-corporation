import { TimClient, type TeamMemberRow } from "@/components/team/tim-client";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export default async function TimPage() {
  const currentProfile = await requireProfile(["spv"]);
  const supabase = await createClient();

  const [profilesRes, activeLeadsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, username, role, is_active")
      .order("role", { ascending: true })
      .order("full_name", { ascending: true }),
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
      Pick<Profile, "id" | "full_name" | "username" | "role" | "is_active">
    >
  ).map((p) => ({
    ...p,
    activeLeadCount: countMap.get(p.id) ?? 0,
  }));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Kelola Tim Sales
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Buat akun Sales baru, ubah nama, atur ulang kata sandi, atau nonaktifkan akun.
        </p>
      </div>

      <TimClient members={members} currentUserId={currentProfile.id} />
    </div>
  );
}
