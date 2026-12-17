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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Pengaturan Master Data
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tambah, ubah nama, atau nonaktifkan tipe mobil, sumber prospek, dan alasan Lost.
        </p>
      </div>

      <SettingsClient
        carModels={(carsRes.data ?? []) as MasterRow[]}
        leadSources={(sourcesRes.data ?? []) as MasterRow[]}
        lostReasons={(reasonsRes.data ?? []) as MasterRow[]}
      />
    </div>
  );
}
