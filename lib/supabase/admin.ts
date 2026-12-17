import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "./env";

/**
 * Klien admin Supabase KHUSUS SERVER.
 * Memakai SUPABASE_SERVICE_ROLE_KEY dan tidak boleh pernah diimpor di komponen klien.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("Admin client tidak boleh dipanggil di browser.");
  }

  const { url } = getSupabasePublicEnv();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY belum diatur di environment server."
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
