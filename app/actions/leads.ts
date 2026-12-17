"use server";

import { revalidatePath } from "next/cache";
import { isManagerRole, MANAGER_ROLES, ROLE_LABELS } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getTodayWibIso } from "@/lib/utils/date";
import { normalizePhone } from "@/lib/utils/phone";
import {
  assignLeadSchema,
  changeLeadStageSchema,
  createLeadSchema,
  updateLeadDetailsSchema,
} from "@/lib/validators/leads";
import { LEAD_STAGE_META, type LeadStage } from "@/types/database";

export interface LeadActionResult {
  ok: boolean;
  message: string;
  leadId?: string;
}

export interface DuplicatePhoneResult {
  isDuplicate: boolean;
  message?: string;
}

async function lookupDuplicateMessage(
  phoneRaw: string
): Promise<DuplicatePhoneResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_phone_duplicate", {
    phone: phoneRaw,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return { isDuplicate: false };
  }

  const row = data[0] as {
    is_duplicate: boolean;
    owner_name: string | null;
    stage: LeadStage | null;
  };

  if (!row?.is_duplicate) {
    return { isDuplicate: false };
  }

  const ownerName = row.owner_name ?? "Sales lain";
  const stageLabel = row.stage ? LEAD_STAGE_META[row.stage].label : "-";

  return {
    isDuplicate: true,
    message: `Nomor ini sudah terdaftar dan sedang dipegang oleh ${ownerName} (tahap: ${stageLabel}).`,
  };
}

export async function checkPhoneDuplicateAction(
  phoneRaw: string
): Promise<DuplicatePhoneResult> {
  await requireProfile();
  try {
    normalizePhone(phoneRaw);
  } catch {
    return { isDuplicate: false };
  }
  return lookupDuplicateMessage(phoneRaw);
}

export async function createLeadAction(input: {
  customerName: string;
  phoneRaw: string;
  sourceId: string;
  carModelId: string;
  ownerId?: string;
  createdDate?: string | null;
  nextFollowupDate?: string | null;
  notes?: string;
}): Promise<LeadActionResult> {
  const profile = await requireProfile();

  const parsed = createLeadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data prospek tidak valid.",
    };
  }

  const dup = await lookupDuplicateMessage(parsed.data.phoneRaw);
  if (dup.isDuplicate) {
    return {
      ok: false,
      message: dup.message!,
    };
  }

  const supabase = await createClient();
  let targetOwnerId = profile.id;

  if (isManagerRole(profile.role) && parsed.data.ownerId) {
    const { data: targetProfile } = await supabase
      .from("profiles")
      .select("id, is_active")
      .eq("id", parsed.data.ownerId)
      .maybeSingle();

    if (!targetProfile || !targetProfile.is_active) {
      return {
        ok: false,
        message: "Sales tujuan tidak ditemukan atau sedang nonaktif.",
      };
    }
    targetOwnerId = targetProfile.id;
  }

  const normalized = normalizePhone(parsed.data.phoneRaw);

  let customCreatedAt: string | undefined;
  const todayWib = getTodayWibIso();
  if (parsed.data.createdDate && parsed.data.createdDate !== todayWib) {
    const wibTime = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date());
    const candidate = `${parsed.data.createdDate}T${wibTime}+07:00`;
    if (Number.isFinite(Date.parse(candidate))) {
      customCreatedAt = candidate;
    }
  }

  const insertPayload: Record<string, unknown> = {
    customer_name: parsed.data.customerName,
    phone_raw: parsed.data.phoneRaw.trim(),
    phone_normalized: normalized,
    source_id: parsed.data.sourceId,
    car_model_id: parsed.data.carModelId,
    owner_id: targetOwnerId,
    created_by: profile.id,
    next_followup_date: parsed.data.nextFollowupDate || null,
    notes: parsed.data.notes?.trim() || null,
  };
  if (customCreatedAt) {
    insertPayload.created_at = customCreatedAt;
  }

  const { data: inserted, error } = await supabase
    .from("leads")
    .insert(insertPayload)
    .select("id")
    .single();

  if (error || !inserted) {
    if (error?.code === "23505") {
      const raceDup = await lookupDuplicateMessage(parsed.data.phoneRaw);
      if (raceDup.isDuplicate && raceDup.message) {
        return { ok: false, message: raceDup.message };
      }
      return {
        ok: false,
        message: "Nomor HP ini sudah terdaftar oleh Sales lain.",
      };
    }

    return {
      ok: false,
      message: error?.message ?? "Gagal menyimpan prospek baru.",
    };
  }

  revalidatePath("/prospek");
  revalidatePath("/hari-ini");
  revalidatePath("/dashboard");

  return {
    ok: true,
    leadId: inserted.id,
    message: "Prospek baru berhasil disimpan.",
  };
}

export async function updateLeadDetailsAction(input: {
  leadId: string;
  customerName: string;
  sourceId: string;
  carModelId: string;
  nextFollowupDate?: string | null;
  notes?: string | null;
}): Promise<LeadActionResult> {
  const profile = await requireProfile();

  const parsed = updateLeadDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data perubahan tidak valid.",
    };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("leads")
    .select("id, stage")
    .eq("id", parsed.data.leadId)
    .maybeSingle();

  if (!existing) {
    return {
      ok: false,
      message: "Prospek tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  if (existing.stage === "do" && !isManagerRole(profile.role)) {
    return {
      ok: false,
      message:
        "Prospek yang sudah berstatus DO hanya dapat dikoreksi oleh Admin atau SPV.",
    };
  }

  const { error } = await supabase
    .from("leads")
    .update({
      customer_name: parsed.data.customerName,
      source_id: parsed.data.sourceId,
      car_model_id: parsed.data.carModelId,
      next_followup_date: parsed.data.nextFollowupDate || null,
      notes: parsed.data.notes?.trim() || null,
    })
    .eq("id", parsed.data.leadId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/prospek/${parsed.data.leadId}`);
  revalidatePath("/prospek");
  revalidatePath("/hari-ini");

  return { ok: true, message: "Detail prospek berhasil diperbarui." };
}

export async function changeLeadStageAction(input: {
  leadId: string;
  toStage: LeadStage;
  testDriveDate?: string | null;
  spkNumber?: string | null;
  spkDate?: string | null;
  doDate?: string | null;
  lostReasonId?: string | null;
  lostNote?: string | null;
  reopenNote?: string | null;
}): Promise<LeadActionResult> {
  const profile = await requireProfile();

  const parsed = changeLeadStageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Isian tahap tidak valid.",
    };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("leads")
    .select("id, stage, notes")
    .eq("id", parsed.data.leadId)
    .maybeSingle();

  if (!existing) {
    return {
      ok: false,
      message: "Prospek tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  if (existing.stage === "do" && !isManagerRole(profile.role)) {
    return {
      ok: false,
      message:
        "Prospek yang sudah berstatus DO hanya dapat dikoreksi oleh Admin atau SPV.",
    };
  }

  const isReopeningLost =
    existing.stage === "lost" && parsed.data.toStage !== "lost";

  if (isReopeningLost && (!parsed.data.reopenNote || parsed.data.reopenNote.trim().length < 3)) {
    return {
      ok: false,
      message: "Mohon isi catatan singkat alasan membuka kembali prospek Lost.",
    };
  }

  const updatePayload: Record<string, unknown> = {
    stage: parsed.data.toStage,
  };

  if (parsed.data.toStage === "test_drive") {
    updatePayload.test_drive_date = parsed.data.testDriveDate;
  } else if (parsed.data.toStage === "spk") {
    updatePayload.spk_number = parsed.data.spkNumber?.trim();
    updatePayload.spk_date = parsed.data.spkDate;
  } else if (parsed.data.toStage === "do") {
    updatePayload.do_date = parsed.data.doDate;
  } else if (parsed.data.toStage === "lost") {
    updatePayload.lost_reason_id = parsed.data.lostReasonId;
    updatePayload.lost_note = parsed.data.lostNote?.trim() || null;
  }

  if (isReopeningLost) {
    const prefix = existing.notes ? `${existing.notes}\n\n` : "";
    updatePayload.notes = `${prefix}[Dibuka kembali oleh ${profile.full_name}]: ${parsed.data.reopenNote?.trim()}`;
    updatePayload.lost_reason_id = null;
    updatePayload.lost_note = null;
  }

  const { error } = await supabase
    .from("leads")
    .update(updatePayload)
    .eq("id", parsed.data.leadId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/prospek/${parsed.data.leadId}`);
  revalidatePath("/prospek");
  revalidatePath("/hari-ini");
  revalidatePath("/dashboard");

  return {
    ok: true,
    message: `Tahap berhasil diperbarui ke ${LEAD_STAGE_META[parsed.data.toStage].label}.`,
  };
}

export async function assignLeadAction(input: {
  leadId: string;
  toOwnerId: string;
  reason?: string;
}): Promise<LeadActionResult> {
  const actor = await requireProfile(MANAGER_ROLES);

  const parsed = assignLeadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data pemindahan tidak valid.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("transfer_leads_bulk", {
    p_lead_ids: [parsed.data.leadId],
    p_to_owner_id: parsed.data.toOwnerId,
    p_reason:
      parsed.data.reason?.trim() ||
      `Dibagikan / dipindahkan oleh ${ROLE_LABELS[actor.role]}`,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  if (!data) {
    return {
      ok: false,
      message: "Pemegang prospek sudah sama dengan pilihan Anda.",
    };
  }

  revalidatePath(`/prospek/${parsed.data.leadId}`);
  revalidatePath("/prospek");
  revalidatePath("/hari-ini");
  revalidatePath("/dashboard");

  return {
    ok: true,
    message: "Prospek berhasil dibagikan ke Sales tujuan.",
  };
}

export async function toggleArchiveLeadAction(
  leadId: string,
  archive: boolean
): Promise<LeadActionResult> {
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("leads")
    .select("id, stage")
    .eq("id", leadId)
    .maybeSingle();

  if (!existing) {
    return {
      ok: false,
      message: "Prospek tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  if (existing.stage === "do" && !isManagerRole(profile.role)) {
    return {
      ok: false,
      message: "Prospek yang sudah DO hanya dapat dikoreksi oleh Admin atau SPV.",
    };
  }

  const { error } = await supabase
    .from("leads")
    .update({ is_archived: archive })
    .eq("id", leadId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/prospek/${leadId}`);
  revalidatePath("/prospek");
  revalidatePath("/hari-ini");

  return {
    ok: true,
    message: archive
      ? "Prospek berhasil diarsipkan."
      : "Prospek berhasil dipulihkan dari arsip.",
  };
}

export async function markLeadContactedAction(
  leadId: string
): Promise<LeadActionResult> {
  await requireProfile();
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("leads")
    .select("id, stage")
    .eq("id", leadId)
    .maybeSingle();

  if (!existing) {
    return {
      ok: false,
      message: "Prospek tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  if (existing.stage !== "new_lead") {
    return {
      ok: true,
      message: "Prospek sudah ditandai pernah dihubungi.",
    };
  }

  const { error } = await supabase
    .from("leads")
    .update({ stage: "contacted" })
    .eq("id", leadId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/hari-ini");
  revalidatePath("/prospek");
  revalidatePath(`/prospek/${leadId}`);
  revalidatePath("/dashboard");

  return {
    ok: true,
    message: "Status diubah menjadi Contacted. Tanda terlambat telah dibersihkan.",
  };
}

export async function transferLeadsBulkAction(input: {
  leadIds: string[];
  toOwnerId: string;
  reason?: string;
}): Promise<LeadActionResult> {
  const actor = await requireProfile(MANAGER_ROLES);

  if (!input.leadIds.length) {
    return { ok: false, message: "Pilih minimal satu prospek untuk dipindahkan." };
  }

  if (!input.toOwnerId) {
    return { ok: false, message: "Pilih Sales tujuan pemindahan." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("transfer_leads_bulk", {
    p_lead_ids: input.leadIds,
    p_to_owner_id: input.toOwnerId,
    p_reason:
      input.reason?.trim() ||
      `Pemindahan massal oleh ${ROLE_LABELS[actor.role]}`,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/prospek");
  revalidatePath("/hari-ini");
  revalidatePath("/dashboard");
  revalidatePath("/rapor-sales");

  return {
    ok: true,
    message: `${data ?? 0} prospek berhasil dipindahkan ke Sales tujuan.`,
  };
}
