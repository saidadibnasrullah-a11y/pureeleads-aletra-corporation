function sanitizeSupabaseUrl(raw: string | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  const match = trimmed.match(/^(https?:\/\/[^/\s]+)/i);
  return match ? match[1] : trimmed;
}

export function hasSupabaseEnv(): boolean {
  const url = sanitizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

  return Boolean(
    url &&
      anonKey &&
      /^https?:\/\/.+/.test(url) &&
      !url.includes("your-project-ref")
  );
}

export function getSupabasePublicEnv() {
  const url = sanitizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

  if (!url || !anonKey) {
    throw new Error(
      "Konfigurasi Supabase belum lengkap. Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY terisi."
    );
  }

  return { url, anonKey };
}
