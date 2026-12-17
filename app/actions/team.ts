"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { usernameSchema, usernameToInternalEmail } from "@/lib/validators/auth";

const createSalesSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(80, "Nama terlalu panjang."),
  username: usernameSchema,
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(100, "Kata sandi terlalu panjang."),
});

const renameMemberSchema = z.object({
  userId: z.string().uuid(),
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(80, "Nama terlalu panjang."),
});

const resetPasswordSchema = z.object({
  userId: z.string().uuid(),
  newPassword: z
    .string()
    .min(8, "Kata sandi baru minimal 8 karakter.")
    .max(100, "Kata sandi terlalu panjang."),
});

export async function createTeamMemberAction(input: {
  fullName: string;
  username: string;
  password: string;
}): Promise<{ ok: boolean; message: string }> {
  await requireProfile(["spv"]);

  const parsed = createSalesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data akun tidak valid.",
    };
  }

  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("username", parsed.data.username)
    .maybeSingle();

  if (existing) {
    return {
      ok: false,
      message: "Username sudah dipakai. Gunakan username lain.",
    };
  }

  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email: usernameToInternalEmail(parsed.data.username),
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.fullName,
      username: parsed.data.username,
      role: "sales",
    },
  });

  if (authErr || !created.user) {
    return {
      ok: false,
      message: authErr?.message ?? "Gagal membuat akun login Sales.",
    };
  }

  const { error: profileErr } = await admin.from("profiles").insert({
    id: created.user.id,
    full_name: parsed.data.fullName,
    username: parsed.data.username,
    role: "sales",
    is_active: true,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return {
      ok: false,
      message: `Gagal menyimpan profil Sales: ${profileErr.message}`,
    };
  }

  revalidatePath("/tim");
  revalidatePath("/target");
  revalidatePath("/rapor-sales");
  revalidatePath("/prospek");

  return {
    ok: true,
    message: `Akun Sales "${parsed.data.fullName}" berhasil dibuat.`,
  };
}

export async function renameTeamMemberAction(input: {
  userId: string;
  fullName: string;
}): Promise<{ ok: boolean; message: string }> {
  await requireProfile(["spv"]);

  const parsed = renameMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Nama tidak valid.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName })
    .eq("id", parsed.data.userId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/tim");
  revalidatePath("/target");
  revalidatePath("/rapor-sales");
  revalidatePath("/prospek");

  return { ok: true, message: "Nama akun berhasil diperbarui." };
}

export async function resetTeamPasswordAction(input: {
  userId: string;
  newPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  await requireProfile(["spv"]);

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Kata sandi tidak valid.",
    };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(parsed.data.userId, {
    password: parsed.data.newPassword,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  return {
    ok: true,
    message: "Kata sandi akun berhasil diatur ulang.",
  };
}

export async function toggleTeamActiveAction(input: {
  userId: string;
  nextActive: boolean;
  transferToUserId?: string;
}): Promise<{ ok: boolean; message: string }> {
  const currentSpv = await requireProfile(["spv"]);

  if (input.userId === currentSpv.id && !input.nextActive) {
    return {
      ok: false,
      message: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
    };
  }

  const supabase = await createClient();
  let movedCount = 0;

  if (!input.nextActive && input.transferToUserId) {
    if (input.transferToUserId === input.userId) {
      return {
        ok: false,
        message: "Sales tujuan pemindahan harus berbeda.",
      };
    }

    const { data: activeLeads } = await supabase
      .from("leads")
      .select("id")
      .eq("owner_id", input.userId)
      .eq("is_archived", false)
      .not("stage", "in", "(do,lost)");

    const leadIds = (activeLeads ?? []).map((l) => l.id);
    if (leadIds.length > 0) {
      const { data: count, error: moveErr } = await supabase.rpc(
        "transfer_leads_bulk",
        {
          p_lead_ids: leadIds,
          p_to_owner_id: input.transferToUserId,
          p_reason: "Akun Sales dinonaktifkan oleh SPV",
        }
      );

      if (moveErr) {
        return {
          ok: false,
          message: `Gagal memindahkan prospek aktif: ${moveErr.message}`,
        };
      }
      movedCount = Number(count ?? 0);
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ is_active: input.nextActive })
    .eq("id", input.userId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/tim");
  revalidatePath("/prospek");
  revalidatePath("/dashboard");
  revalidatePath("/target");
  revalidatePath("/rapor-sales");

  if (!input.nextActive && movedCount > 0) {
    return {
      ok: true,
      message: `Akun dinonaktifkan dan ${movedCount} prospek aktif telah dipindahkan.`,
    };
  }

  return {
    ok: true,
    message: input.nextActive
      ? "Akun berhasil diaktifkan kembali."
      : "Akun berhasil dinonaktifkan.",
  };
}
