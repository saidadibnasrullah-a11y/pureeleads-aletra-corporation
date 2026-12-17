import { z } from "zod";
import { normalizePhone } from "@/lib/utils/phone";
import type { LeadStage } from "@/types/database";

export const LEAD_STAGES: LeadStage[] = [
  "new_lead",
  "contacted",
  "prospect",
  "test_drive",
  "hot_prospect",
  "spk",
  "do",
  "lost",
];

const isoDateOptional = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine(
    (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
    "Format tanggal tidak valid."
  );

export const createLeadSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Nama pelanggan minimal 2 karakter.")
    .max(120, "Nama pelanggan terlalu panjang."),
  phoneRaw: z
    .string()
    .trim()
    .min(1, "Nomor HP wajib diisi.")
    .superRefine((val, ctx) => {
      try {
        normalizePhone(val);
      } catch (err) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            err instanceof Error ? err.message : "Nomor telepon tidak valid.",
        });
      }
    }),
  sourceId: z.string().uuid("Pilih sumber prospek yang valid."),
  carModelId: z.string().uuid("Pilih tipe mobil yang valid."),
  ownerId: z.string().uuid("Pilih Sales pemegang.").optional().or(z.literal("")),
  createdDate: isoDateOptional,
  nextFollowupDate: isoDateOptional,
  notes: z.string().trim().max(2000, "Catatan maksimal 2000 karakter.").optional(),
});

export const updateLeadDetailsSchema = z.object({
  leadId: z.string().uuid(),
  customerName: z
    .string()
    .trim()
    .min(2, "Nama pelanggan minimal 2 karakter.")
    .max(120, "Nama pelanggan terlalu panjang."),
  sourceId: z.string().uuid("Pilih sumber prospek yang valid."),
  carModelId: z.string().uuid("Pilih tipe mobil yang valid."),
  nextFollowupDate: isoDateOptional,
  notes: z
    .string()
    .trim()
    .max(2000, "Catatan maksimal 2000 karakter.")
    .optional()
    .nullable(),
});

export const changeLeadStageSchema = z
  .object({
    leadId: z.string().uuid(),
    toStage: z.enum([
      "new_lead",
      "contacted",
      "prospect",
      "test_drive",
      "hot_prospect",
      "spk",
      "do",
      "lost",
    ]),
    testDriveDate: isoDateOptional,
    spkNumber: z.string().trim().max(80).optional().nullable(),
    spkDate: isoDateOptional,
    doDate: isoDateOptional,
    lostReasonId: z.string().uuid().optional().nullable().or(z.literal("")),
    lostNote: z.string().trim().max(1000).optional().nullable(),
    reopenNote: z.string().trim().max(1000).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.toStage === "test_drive" && !val.testDriveDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["testDriveDate"],
        message: "Tanggal Test Drive wajib diisi.",
      });
    }
    if (val.toStage === "spk") {
      if (!val.spkNumber) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["spkNumber"],
          message: "Nomor SPK wajib diisi.",
        });
      }
      if (!val.spkDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["spkDate"],
          message: "Tanggal SPK wajib diisi.",
        });
      }
    }
    if (val.toStage === "do" && !val.doDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["doDate"],
        message: "Tanggal serah terima (DO) wajib diisi.",
      });
    }
    if (val.toStage === "lost" && !val.lostReasonId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lostReasonId"],
        message: "Alasan Lost wajib dipilih.",
      });
    }
  });

export const assignLeadSchema = z.object({
  leadId: z.string().uuid(),
  toOwnerId: z.string().uuid("Pilih Sales tujuan."),
  reason: z.string().trim().max(300).optional(),
});
