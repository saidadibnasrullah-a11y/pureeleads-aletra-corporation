import { HariIniClient } from "@/components/leads/hari-ini-client";
import { requireProfile } from "@/lib/auth/session";
import { getSalesOwnActiveLeads } from "@/lib/queries/leads";

export default async function HariIniPage() {
  const profile = await requireProfile(["sales"]);
  const leads = await getSalesOwnActiveLeads(profile.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Hari Ini
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Prioritas harian: prospek terlambat merah, jadwal follow-up hari ini, dan follow-up yang terlewat.
        </p>
      </div>

      <HariIniClient leads={leads} />
    </div>
  );
}
