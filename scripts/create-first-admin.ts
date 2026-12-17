/**
 * Skrip sekali jalan untuk membuat akun Admin pertama di Supabase.
 * Jalankan dari root proyek:
 *   npm run seed:admin
 *
 * Pastikan file .env.local sudah berisi:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   FIRST_ADMIN_USERNAME
 *   FIRST_ADMIN_PASSWORD (min 8 karakter)
 *   FIRST_ADMIN_FULL_NAME
 */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadDotEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;

  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadDotEnvLocal();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const username = (process.env.FIRST_ADMIN_USERNAME || "").trim().toLowerCase();
  const password = process.env.FIRST_ADMIN_PASSWORD || "";
  const fullName = (
    process.env.FIRST_ADMIN_FULL_NAME || "Admin Aletra Puri"
  ).trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "Error: NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi di .env.local."
    );
    process.exit(1);
  }

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    console.error(
      "Error: FIRST_ADMIN_USERNAME harus 3–32 karakter (huruf kecil, angka, titik, _ atau -)."
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("Error: FIRST_ADMIN_PASSWORD minimal 8 karakter.");
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const internalEmail = `${username}@aletra.internal`;

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id, username, role")
    .eq("username", username)
    .maybeSingle();

  if (existingProfile) {
    console.log(
      `Akun dengan username "${existingProfile.username}" (peran: ${existingProfile.role}) sudah ada.`
    );
    return;
  }

  const { data: createdAuth, error: authError } =
    await supabase.auth.admin.createUser({
      email: internalEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        username,
        role: "admin",
      },
    });

  if (authError || !createdAuth.user) {
    console.error("Gagal membuat user di Supabase Auth:", authError?.message);
    process.exit(1);
  }

  const { error: profileError } = await supabase.from("profiles").insert({
    id: createdAuth.user.id,
    full_name: fullName,
    username,
    role: "admin",
    is_active: true,
  });

  if (profileError) {
    await supabase.auth.admin.deleteUser(createdAuth.user.id);
    console.error("Gagal membuat profil Admin:", profileError.message);
    process.exit(1);
  }

  console.log("Berhasil membuat akun Admin pertama!");
  console.log(`- Nama     : ${fullName}`);
  console.log(`- Username : ${username}`);
  console.log("Penting: segera ganti kata sandi setelah login pertama melalui menu Profil.");
}

main().catch((err) => {
  console.error("Terjadi kesalahan:", err);
  process.exit(1);
});
