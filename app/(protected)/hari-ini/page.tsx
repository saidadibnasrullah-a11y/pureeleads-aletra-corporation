import { CalendarCheck, Plus } from "lucide-react";
import Link from "next/link";
import { PageHero } from "@/components/layout/page-hero";
import { HariIniClient } from "@/components/leads/hari-ini-client";
import { requireProfile } from "@/lib/auth/session";
import { getSalesOwnActiveLeads } from "@/lib/queries/leads";

export default async function HariIniPage() {
  const profile = await requireProfile(["sales"]);
  const leads = await getSalesOwnActiveLeads(profile.id);

  return (
    <div className="space-y-5">
      <PageHero
        icon={<CalendarCheck className="h-5 w-5" />}
        title="Prioritas Hari Ini"
        badge={`${leads.length} Prospek Aktif`}
        description="Urutan penanganan harian: prospek terlambat, jadwal follow-up hari ini, dan follow-up terlewat."
        actions={
          <Link
            href="/prospek/baru"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/20 bg-white/15 px-4 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
          >
            <Plus className="h-4 w-4" />
            Catat Prospek
          </Link>
        }
      />

      <HariIniClient leads={leads} />
    </div>
  );
}
