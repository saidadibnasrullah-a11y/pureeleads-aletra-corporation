/**
 * Normalisasi nomor telepon Indonesia agar 0812..., +62812..., dan 62812... menjadi sama (0812...).
 * Mengembalikan string ternormalisasi atau melempar Error dengan pesan Bahasa Indonesia.
 */
export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Nomor telepon wajib diisi.");
  }

  if (/[A-Za-z]/.test(trimmed)) {
    throw new Error("Nomor telepon tidak boleh mengandung huruf.");
  }

  let cleaned = trimmed.replace(/[\s\-\(\)\.]+/g, "");

  if (!/^\+?[0-9]+$/.test(cleaned)) {
    throw new Error("Nomor telepon hanya boleh berisi angka dan awalan +62.");
  }

  if (cleaned.startsWith("+62")) {
    cleaned = "0" + cleaned.slice(3);
  } else if (cleaned.startsWith("62")) {
    cleaned = "0" + cleaned.slice(2);
  }

  if (!/^0[0-9]{8,14}$/.test(cleaned)) {
    throw new Error(
      "Nomor telepon tidak valid. Gunakan 9–15 digit nomor Indonesia (contoh: 08123456789)."
    );
  }

  return cleaned;
}

/**
 * Mengubah nomor ternormalisasi (08xx...) ke URL wa.me/628xx... tanpa tanda +.
 */
export function toWhatsAppUrl(phoneNormalized: string): string {
  const clean = phoneNormalized.replace(/[^0-9]/g, "");
  const intl = clean.startsWith("0") ? `62${clean.slice(1)}` : clean;
  return `https://wa.me/${intl}`;
}
