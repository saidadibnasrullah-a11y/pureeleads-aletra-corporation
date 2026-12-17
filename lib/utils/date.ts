const WIB_TIMEZONE = "Asia/Jakarta";

/**
 * Format timestamp UTC menjadi tampilan tanggal dan jam WIB.
 */
export function formatWibDateTime(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date) + " WIB";
}

/**
 * Format tanggal (YYYY-MM-DD atau timestamptz) ke format Indonesia WIB.
 */
export function formatWibDate(iso: string | Date): string {
  const date =
    typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso)
      ? new Date(`${iso}T00:00:00+07:00`)
      : typeof iso === "string"
        ? new Date(iso)
        : iso;

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Tanggal hari ini di zona waktu WIB dalam format YYYY-MM-DD.
 */
export function getTodayWibIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Hitung selisih menit bulat ke bawah dari waktu masuk sampai sekarang.
 */
export function minutesSince(iso: string, nowMs: number = Date.now()): number {
  const createdMs = new Date(iso).getTime();
  return Math.max(0, Math.floor((nowMs - createdMs) / 60000));
}
