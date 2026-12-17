"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  canManageUser,
  DEFAULT_SALES_JOB_TITLE,
  getProfileRoleLabel,
  MANAGER_ROLES,
  ROLE_LABELS,
} from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { usernameSchema, usernameToInternalEmail } from "@/lib/validators/auth";
import type { UserRole } from "@/types/database";

const userRoleSchema = z.enum(["admin", "spv", "sales"]);
const salesJobTitleSchema = z.enum(["Sales Consultant", "Sales Counter"]);

const createMemberSchema = z.object({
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
  role: userRoleSchema.default("sales"),
  jobTitle: salesJobTitleSchema.optional().nullable(),
});

const updateMemberSchema = z.object({
  userId: z.string().uuid(),
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(80, "Nama terlalu panjang."),
  role: userRoleSchema.optional(),
  jobTitle: salesJobTitleSchema.optional().nullable(),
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
  role?: UserRole;
  jobTitle?: string | null;
}): Promise<{ ok: boolean; message: string }> {
  const actor = await requireProfile(MANAGER_ROLES);

  const parsed = createMemberSchema.safeParse({
    ...input,
    role: input.role ?? "sales",
    jobTitle: input.jobTitle || undefined,
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data akun tidak valid.",
    };
  }

  const targetRole = parsed.data.role;
  if (actor.role !== "admin" && targetRole !== "sales") {
    return {
      ok: false,
      message: "Hanya Admin yang dapat membuat akun Admin atau SPV.",
    };
  }

  const targetJobTitle =
    targetRole === "sales"
      ? parsed.data.jobTitle ?? DEFAULT_SALES_JOB_TITLE
      : null;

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
      role: targetRole,
      job_title: targetJobTitle,
    },
  });

  if (authErr || !created.user) {
    return {
      ok: false,
      message: authErr?.message ?? "Gagal membuat akun login.",
    };
  }

  const { error: profileErr } = await admin.from("profiles").insert({
    id: created.user.id,
    full_name: parsed.data.fullName,
    username: parsed.data.username,
    role: targetRole,
    job_title: targetJobTitle,
    is_active: true,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return {
      ok: false,
      message: `Gagal menyimpan profil akun: ${profileErr.message}`,
    };
  }

  revalidatePath("/tim");
  revalidatePath("/target");
  revalidatePath("/rapor-sales");
  revalidatePath("/prospek");

  return {
    ok: true,
    message: `Akun ${getProfileRoleLabel(targetRole, targetJobTitle)} "${parsed.data.fullName}" berhasil dibuat.`,
  };
}

export async function updateTeamMemberAction(input: {
  userId: string;
  fullName: string;
  role?: UserRole;
  jobTitle?: string | null;
}): Promise<{ ok: boolean; message: string }> {
  const actor = await requireProfile(MANAGER_ROLES);

  const parsed = updateMemberSchema.safeParse({
    ...input,
    jobTitle: input.jobTitle || undefined,
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data akun tidak valid.",
    };
  }

  const admin = createAdminClient();
  const { data: targetProfile } = await admin
    .from("profiles")
    .select("id, username, role, job_title")
    .eq("id", parsed.data.userId)
    .maybeSingle<{
      id: string;
      username: string;
      role: UserRole;
      job_title: string | null;
    }>();

  if (!targetProfile) {
    return { ok: false, message: "Akun tidak ditemukan." };
  }

  if (!canManageUser(actor.role, targetProfile.role)) {
    return {
      ok: false,
      message: "SPV hanya dapat mengelola akun Sales.",
    };
  }

  const nextRole = parsed.data.role ?? targetProfile.role;
  const roleChanged = nextRole !== targetProfile.role;

  if (roleChanged) {
    if (actor.role !== "admin") {
      return {
        ok: false,
        message: "Hanya Admin yang dapat mengubah peran akun.",
      };
    }
    if (targetProfile.id === actor.id) {
      return {
        ok: false,
        message: "Anda tidak dapat mengubah peran akun Anda sendiri.",
      };
    }
  }

  const nextJobTitle =
    nextRole === "sales"
      ? parsed.data.jobTitle ?? targetProfile.job_title ?? DEFAULT_SALES_JOB_TITLE
      : null;

  const supabase = await createClient();
  const updatePayload: {
    full_name: string;
    role?: UserRole;
    job_title: string | null;
  } = {
    full_name: parsed.data.fullName,
    job_title: nextJobTitle,
  };
  if (roleChanged) {
    updatePayload.role = nextRole;
  }

  const { error } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", parsed.data.userId);

  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.auth.admin.updateUserById(parsed.data.userId, {
    user_metadata: {
      full_name: parsed.data.fullName,
      username: targetProfile.username,
      role: nextRole,
      job_title: nextJobTitle,
    },
  });

  revalidatePath("/tim");
  revalidatePath("/target");
  revalidatePath("/rapor-sales");
  revalidatePath("/prospek");

  return {
    ok: true,
    message: `Data akun (${getProfileRoleLabel(nextRole, nextJobTitle)}) berhasil diperbarui.`,
  };
}

export async function resetTeamPasswordAction(input: {
  userId: string;
  newPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  const actor = await requireProfile(MANAGER_ROLES);

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Kata sandi tidak valid.",
    };
  }

  const admin = createAdminClient();
  const { data: targetProfile } = await admin
    .from("profiles")
    .select("id, role")
    .eq("id", parsed.data.userId)
    .maybeSingle<{ id: string; role: UserRole }>();

  if (!targetProfile) {
    return { ok: false, message: "Akun tidak ditemukan." };
  }

  if (!canManageUser(actor.role, targetProfile.role)) {
    return {
      ok: false,
      message: "SPV hanya dapat mengatur ulang kata sandi akun Sales.",
    };
  }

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
  const actor = await requireProfile(MANAGER_ROLES);

  if (actor.role !== "admin") {
    return {
      ok: false,
      message: "Hanya Admin yang dapat mengaktifkan atau menonaktifkan akun.",
    };
  }

  if (input.userId === actor.id && !input.nextActive) {
    return {
      ok: false,
      message: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
    };
  }

  const admin = createAdminClient();
  const { data: targetProfile } = await admin
    .from("profiles")
    .select("id, role")
    .eq("id", input.userId)
    .maybeSingle<{ id: string; role: UserRole }>();

  if (!targetProfile) {
    return { ok: false, message: "Akun tidak ditemukan." };
  }

  if (!canManageUser(actor.role, targetProfile.role)) {
    return {
      ok: false,
      message: "SPV hanya dapat mengubah status aktif akun Sales.",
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
          p_reason: `Akun dinonaktifkan oleh ${ROLE_LABELS[actor.role]}`,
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
