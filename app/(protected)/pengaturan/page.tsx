import { Settings } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import { SettingsClient, type MasterRow } from "@/components/settings/settings-client";
import { MANAGER_ROLES } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function PengaturanPage() {
  await requireProfile(MANAGER_ROLES);
  const supabase = await createClient();

  const [carsRes, sourcesRes, reasonsRes] = await Promise.all([
    supabase
      .from("car_models")
      .select("id, name, is_active, sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("lead_sources")
      .select("id, name, is_active, sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("lost_reasons")
      .select("id, name, is_active, sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-5">
      <PageHero
        icon={<Settings className="h-5 w-5" />}
        title="Pengaturan Master Data"
        description="Tambah, ubah nama, atau nonaktifkan tipe mobil, sumber prospek, dan alasan Lost."
      />

      <SettingsClient
        carModels={(carsRes.data ?? []) as MasterRow[]}
        leadSources={(sourcesRes.data ?? []) as MasterRow[]}
        lostReasons={(reasonsRes.data ?? []) as MasterRow[]}
      />
    </div>
  );
}
