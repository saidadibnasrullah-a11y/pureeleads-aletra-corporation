import { LeadsListClient } from "@/components/leads/leads-list-client";
import { isManagerRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import {
  getActiveMasterOptions,
  getLeadsList,
  type LeadFilters,
} from "@/lib/queries/leads";

export default async function ProspekPage({
  searchParams,
}: {
  searchParams: Promise<LeadFilters>;
}) {
  const profile = await requireProfile();
  const filters = await searchParams;

  const [leads, options] = await Promise.all([
    getLeadsList(filters),
    getActiveMasterOptions(profile.role),
  ]);

  const isManager = isManagerRole(profile.role);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {isManager ? "Semua Prospek Tim" : "Prospek Saya"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isManager
            ? "Pantau seluruh prospek tim, saring per Sales atau tahap, dan buka detail untuk membagikan."
            : "Kelola seluruh calon pelanggan yang Anda tangani."}
        </p>
      </div>

      <LeadsListClient
        leads={leads}
        userRole={profile.role}
        initialFilters={filters}
        carModels={options.carModels}
        leadSources={options.leadSources}
        activeTeam={options.activeTeam}
      />
    </div>
  );
}
