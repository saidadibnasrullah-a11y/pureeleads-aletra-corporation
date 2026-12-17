import { Plus, Users } from "lucide-react";
import Link from "next/link";
import { PageHero } from "@/components/layout/page-hero";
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
      <PageHero
        icon={<Users className="h-5 w-5" />}
        title={isManager ? "Semua Prospek Tim" : "Prospek Saya"}
        badge={`${leads.length} Prospek`}
        description={
          isManager
            ? "Pantau seluruh prospek tim, saring per Sales atau tahap, dan buka detail untuk membagikan."
            : "Kelola seluruh calon pelanggan yang Anda tangani."
        }
        actions={
          <Link
            href="/prospek/baru"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/20 bg-white/15 px-4 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
          >
            <Plus className="h-4 w-4" />
            Tambah Prospek
          </Link>
        }
      />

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
