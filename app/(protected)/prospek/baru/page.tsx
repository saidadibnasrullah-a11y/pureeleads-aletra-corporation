import { UserPlus } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import { NewLeadForm } from "@/components/leads/new-lead-form";
import { isManagerRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { getActiveMasterOptions } from "@/lib/queries/leads";

export default async function ProspekBaruPage() {
  const profile = await requireProfile();
  const options = await getActiveMasterOptions(profile.role);

  return (
    <div className="space-y-5">
      <PageHero
        backHref="/prospek"
        backLabel="Kembali ke Daftar Prospek"
        icon={<UserPlus className="h-5 w-5" />}
        title="Tambah Prospek Baru"
        description={
          isManagerRole(profile.role)
            ? "Catat prospek masuk dan bagikan langsung ke Sales yang bertugas."
            : "Prospek baru akan tercatat otomatis atas nama Anda."
        }
      />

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
