"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  checkLoginRateLimit,
  clearFailedLogins,
  recordFailedLogin,
} from "@/lib/auth/rate-limit";
import { getRoleHomePath } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  changePasswordSchema,
  loginSchema,
  updateProfileSchema,
  usernameToInternalEmail,
} from "@/lib/validators/auth";
import type { UserRole } from "@/types/database";

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function loginAction(input: {
  username: string;
  password: string;
}): Promise<ActionResult> {
  if (!hasSupabaseEnv()) {
    return {
      ok: false,
      message:
        "Koneksi Supabase belum diatur. Lengkapi file .env.local terlebih dahulu.",
    };
  }

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data login tidak valid.",
    };
  }

  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown";
  const rateKey = `${ip}:${parsed.data.username}`;

  const limit = checkLoginRateLimit(rateKey);
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil((limit.retryAfterSeconds ?? 60) / 60));
    return {
      ok: false,
      message: `Terlalu banyak percobaan masuk. Coba lagi dalam ${minutes} menit.`,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameToInternalEmail(parsed.data.username),
    password: parsed.data.password,
  });

  if (error || !data.user) {
    recordFailedLogin(rateKey);
    return {
      ok: false,
      message: "Username atau kata sandi salah.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", data.user.id)
    .single<{ role: UserRole; is_active: boolean }>();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return {
      ok: false,
      message: "Akun Anda sedang dinonaktifkan. Hubungi Admin atau Supervisor.",
    };
  }

  clearFailedLogins(rateKey);
  redirect(getRoleHomePath(profile.role));
}

export async function logoutAction(): Promise<void> {
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function updateProfileAction(input: {
  fullName: string;
  username: string;
}): Promise<ActionResult> {
  const profile = await requireProfile();

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data profil tidak valid.",
    };
  }

  const nextFullName = parsed.data.fullName;
  const nextUsername = parsed.data.username;
  const usernameChanged = nextUsername !== profile.username;

  const admin = createAdminClient();

  if (usernameChanged) {
    const { data: existing } = await admin
      .from("profiles")
      .select("id")
      .eq("username", nextUsername)
      .neq("id", profile.id)
      .maybeSingle();

    if (existing) {
      return {
        ok: false,
        message: "Username sudah dipakai pengguna lain.",
      };
    }

    const { error: authUpdateError } = await admin.auth.admin.updateUserById(
      profile.id,
      {
        email: usernameToInternalEmail(nextUsername),
        email_confirm: true,
        user_metadata: {
          full_name: nextFullName,
          username: nextUsername,
        },
      }
    );

    if (authUpdateError) {
      return {
        ok: false,
        message: "Gagal memperbarui username akun. Coba username lain.",
      };
    }
  }

  const supabase = await createClient();
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: nextFullName,
      username: nextUsername,
    })
    .eq("id", profile.id);

  if (profileError) {
    if (usernameChanged) {
      // Kembalikan email internal Auth agar tetap sinkron dengan profiles
      await admin.auth.admin.updateUserById(profile.id, {
        email: usernameToInternalEmail(profile.username),
        email_confirm: true,
      });
    }
    return {
      ok: false,
      message: "Gagal menyimpan perubahan profil.",
    };
  }

  revalidatePath("/profil");
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: "Profil berhasil diperbarui.",
  };
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const profile = await requireProfile();

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Kata sandi tidak valid.",
    };
  }

  const supabase = await createClient();

  // Verifikasi kata sandi lama sebelum mengganti
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: usernameToInternalEmail(profile.username),
    password: parsed.data.currentPassword,
  });

  if (verifyError) {
    return {
      ok: false,
      message: "Kata sandi lama tidak sesuai.",
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });

  if (updateError) {
    return {
      ok: false,
      message: "Gagal mengubah kata sandi. Pastikan panjang minimal 8 karakter.",
    };
  }

  return {
    ok: true,
    message: "Kata sandi berhasil diperbarui.",
  };
}
