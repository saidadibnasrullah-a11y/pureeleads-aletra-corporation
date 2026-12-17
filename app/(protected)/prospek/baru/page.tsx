import { NewLeadForm } from "@/components/leads/new-lead-form";
import { isManagerRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { getActiveMasterOptions } from "@/lib/queries/leads";

export default async function ProspekBaruPage() {
  const profile = await requireProfile();
  const options = await getActiveMasterOptions(profile.role);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Tambah Prospek Baru
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isManagerRole(profile.role)
            ? "Catat prospek masuk dan bagikan langsung ke Sales yang bertugas."
            : "Prospek baru akan tercatat otomatis atas nama Anda."}
        </p>
      </div>

      <NewLeadForm
        userRole={profile.role}
        currentUserId={profile.id}
        carModels={options.carModels}
        leadSources={options.leadSources}
        activeTeam={options.activeTeam}
      />
    </div>
  );
}
