"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MANAGER_ROLES } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type MasterTable = "car_models" | "lead_sources" | "lost_reasons";

const masterTableSchema = z.enum(["car_models", "lead_sources", "lost_reasons"]);
const nameSchema = z
  .string()
  .trim()
  .min(2, "Nama minimal 2 karakter.")
  .max(80, "Nama maksimal 80 karakter.");

function revalidateMasterConsumers() {
  revalidatePath("/pengaturan");
  revalidatePath("/prospek");
  revalidatePath("/prospek/baru");
  revalidatePath("/dashboard");
}

export async function addMasterItemAction(input: {
  table: MasterTable;
  name: string;
}): Promise<{ ok: boolean; message: string }> {
  await requireProfile(MANAGER_ROLES);

  const tableParsed = masterTableSchema.safeParse(input.table);
  const nameParsed = nameSchema.safeParse(input.name);
  if (!tableParsed.success || !nameParsed.success) {
    return {
      ok: false,
      message: nameParsed.error?.issues[0]?.message ?? "Input tidak valid.",
    };
  }

  const supabase = await createClient();
  const { data: lastRow } = await supabase
    .from(tableParsed.data)
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextOrder = (lastRow?.sort_order ?? 0) + 1;

  const { error } = await supabase.from(tableParsed.data).insert({
    name: nameParsed.data,
    sort_order: nextOrder,
    is_active: true,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "Nama tersebut sudah ada di daftar." };
    }
    return { ok: false, message: error.message };
  }

  revalidateMasterConsumers();
  return { ok: true, message: `"${nameParsed.data}" berhasil ditambahkan.` };
}

export async function renameMasterItemAction(input: {
  table: MasterTable;
  id: string;
  name: string;
}): Promise<{ ok: boolean; message: string }> {
  await requireProfile(MANAGER_ROLES);

  const tableParsed = masterTableSchema.safeParse(input.table);
  const nameParsed = nameSchema.safeParse(input.name);
  if (!tableParsed.success || !nameParsed.success) {
    return {
      ok: false,
      message: nameParsed.error?.issues[0]?.message ?? "Input tidak valid.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from(tableParsed.data)
    .update({ name: nameParsed.data })
    .eq("id", input.id);

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "Nama tersebut sudah ada di daftar." };
    }
    return { ok: false, message: error.message };
  }

  revalidateMasterConsumers();
  return { ok: true, message: "Nama berhasil diperbarui." };
}

export async function toggleMasterItemAction(input: {
  table: MasterTable;
  id: string;
  isActive: boolean;
}): Promise<{ ok: boolean; message: string }> {
  await requireProfile(MANAGER_ROLES);

  const tableParsed = masterTableSchema.safeParse(input.table);
  if (!tableParsed.success) {
    return { ok: false, message: "Kategori tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from(tableParsed.data)
    .update({ is_active: input.isActive })
    .eq("id", input.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateMasterConsumers();
  return {
    ok: true,
    message: input.isActive
      ? "Pilihan berhasil diaktifkan kembali."
      : "Pilihan dinonaktifkan (data lama tetap aman).",
  };
}
