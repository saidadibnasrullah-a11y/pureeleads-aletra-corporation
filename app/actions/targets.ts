"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MANAGER_ROLES } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const saveTargetsSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "Format bulan tidak valid."),
  items: z.array(
    z.object({
      salesId: z.string().uuid(),
      targetDo: z.coerce.number().int().min(0, "Target DO minimal 0.").max(999),
      targetSpk: z.coerce.number().int().min(0, "Target SPK minimal 0.").max(999),
    })
  ),
});

export async function saveMonthlyTargetsAction(input: {
  month: string;
  items: Array<{ salesId: string; targetDo: number; targetSpk: number }>;
}): Promise<{ ok: boolean; message: string }> {
  await requireProfile(MANAGER_ROLES);

  const parsed = saveTargetsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data target tidak valid.",
    };
  }

  const monthDate = `${parsed.data.month}-01`;
  const supabase = await createClient();

  const rows = parsed.data.items.map((item) => ({
    sales_id: item.salesId,
    month: monthDate,
    target_do: item.targetDo,
    target_spk: item.targetSpk,
  }));

  if (rows.length === 0) {
    return { ok: false, message: "Belum ada akun Sales untuk diatur targetnya." };
  }

  const { error } = await supabase
    .from("monthly_targets")
    .upsert(rows, { onConflict: "sales_id,month" });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/target");
  revalidatePath("/target-saya");
  revalidatePath("/dashboard");
  revalidatePath("/rapor-sales");

  return {
    ok: true,
    message: "Target bulanan berhasil disimpan.",
  };
}
