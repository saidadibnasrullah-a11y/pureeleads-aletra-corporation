import "server-only";
import ExcelJS from "exceljs";
import { createClient } from "@/lib/supabase/server";
import { formatWibDate, getTodayWibIso } from "@/lib/utils/date";
import { getCurrentWibMonth, getWibMonthRange } from "@/lib/utils/sla";
import { LEAD_STAGE_META, type LeadStage } from "@/types/database";

export type ExportPeriodType =
  | "daily"
  | "weekly"
  | "monthly"
  | "all"
  | "range";

export interface ExportFilterParams {
  period: ExportPeriodType;
  month?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface ExportRow {
  tanggalMasuk: string;
  nama: string;
  nomorHp: string;
  sumber: string;
  tipeMobil: string;
  sales: string;
  tahap: string;
  tanggalTestDrive: string;
  nomorSpk: string;
  tanggalSpk: string;
  tanggalDo: string;
  alasanLost: string;
  waktuResponMenit: string;
}

export const EXPORT_HEADERS = [
  "Tanggal Masuk (WIB)",
  "Nama Pelanggan",
  "Nomor HP",
  "Sumber Prospek",
  "Tipe Mobil",
  "Sales",
  "Tahap",
  "Tanggal Test Drive",
  "Nomor SPK",
  "Tanggal SPK",
  "Tanggal DO",
  "Alasan Lost",
  "Waktu Respon (Menit)",
] as const;

function addDaysWib(ymd: string, delta: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function formatWibTableTimestamp(iso: string): string {
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(iso)) + " WIB"
  );
}

export function resolveExportDateBounds(params: ExportFilterParams): {
  startIso?: string;
  endIso?: string;
  label: string;
  fileSlug: string;
} {
  const today = getTodayWibIso();

  switch (params.period) {
    case "daily":
      return {
        startIso: `${today}T00:00:00+07:00`,
        endIso: `${today}T23:59:59.999+07:00`,
        label: `Harian (${formatWibDate(today)})`,
        fileSlug: `harian-${today}`,
      };
    case "weekly": {
      const from = addDaysWib(today, -6);
      return {
        startIso: `${from}T00:00:00+07:00`,
        endIso: `${today}T23:59:59.999+07:00`,
        label: `Mingguan (${formatWibDate(from)} – ${formatWibDate(today)})`,
        fileSlug: `mingguan-${from}-sd-${today}`,
      };
    }
    case "monthly": {
      const range = getWibMonthRange(params.month || getCurrentWibMonth());
      return {
        startIso: range.startIso,
        endIso: range.endIso,
        label: `Bulanan (${range.label})`,
        fileSlug: `bulanan-${range.month}`,
      };
    }
    case "range": {
      const from =
        params.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(params.dateFrom)
          ? params.dateFrom
          : today;
      const to =
        params.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(params.dateTo)
          ? params.dateTo
          : today;
      const [start, end] = from <= to ? [from, to] : [to, from];
      return {
        startIso: `${start}T00:00:00+07:00`,
        endIso: `${end}T23:59:59.999+07:00`,
        label: `Rentang (${formatWibDate(start)} – ${formatWibDate(end)})`,
        fileSlug: `${start}-sd-${end}`,
      };
    }
    case "all":
    default:
      return {
        label: "Seluruh Data",
        fileSlug: `semua-${today}`,
      };
  }
}

export async function fetchExportRows(
  params: ExportFilterParams
): Promise<{ rows: ExportRow[]; label: string; fileSlug: string }> {
  const supabase = await createClient();
  const bounds = resolveExportDateBounds(params);

  let query = supabase
    .from("leads")
    .select(
      `
      created_at,
      customer_name,
      phone_normalized,
      stage,
      first_contacted_at,
      test_drive_date,
      spk_number,
      spk_date,
      do_date,
      source:lead_sources!leads_source_id_fkey(name),
      car_model:car_models!leads_car_model_id_fkey(name),
      owner:profiles!leads_owner_id_fkey(full_name),
      lost_reason:lost_reasons!leads_lost_reason_id_fkey(name)
    `
    )
    .eq("is_archived", false)
    .order("created_at", { ascending: false });

  if (bounds.startIso) {
    query = query.gte("created_at", bounds.startIso);
  }
  if (bounds.endIso) {
    query = query.lte("created_at", bounds.endIso);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Gagal menyiapkan data ekspor: ${error.message}`);
  }

  const rawRows = (data ?? []) as unknown as Array<{
    created_at: string;
    customer_name: string;
    phone_normalized: string;
    stage: LeadStage;
    first_contacted_at: string | null;
    test_drive_date: string | null;
    spk_number: string | null;
    spk_date: string | null;
    do_date: string | null;
    source: { name: string } | null;
    car_model: { name: string } | null;
    owner: { full_name: string } | null;
    lost_reason: { name: string } | null;
  }>;

  const rows: ExportRow[] = rawRows.map((item) => {
    const responseMinutes = item.first_contacted_at
      ? String(
          Math.max(
            0,
            Math.round(
              (new Date(item.first_contacted_at).getTime() -
                new Date(item.created_at).getTime()) /
                60000
            )
          )
        )
      : "";

    return {
      tanggalMasuk: formatWibTableTimestamp(item.created_at),
      nama: item.customer_name,
      nomorHp: item.phone_normalized,
      sumber: item.source?.name ?? "-",
      tipeMobil: item.car_model?.name ?? "-",
      sales: item.owner?.full_name ?? "-",
      tahap: LEAD_STAGE_META[item.stage]?.label ?? item.stage,
      tanggalTestDrive: item.test_drive_date
        ? formatWibDate(item.test_drive_date)
        : "",
      nomorSpk: item.spk_number ?? "",
      tanggalSpk: item.spk_date ? formatWibDate(item.spk_date) : "",
      tanggalDo: item.do_date ? formatWibDate(item.do_date) : "",
      alasanLost: item.lost_reason?.name ?? "",
      waktuResponMenit: responseMinutes,
    };
  });

  return { rows, label: bounds.label, fileSlug: bounds.fileSlug };
}

function escapeCsvCell(value: string, forceQuote = false): string {
  // Cegah formula injection saat dibuka di Excel
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  const escaped = safe.replace(/"/g, '""');
  if (forceQuote || /[",\r\n]/.test(escaped)) {
    return `"${escaped}"`;
  }
  return escaped;
}

export function buildLeadsCsvBuffer(rows: ExportRow[]): Buffer {
  const lines: string[] = [
    EXPORT_HEADERS.map((h) => escapeCsvCell(h)).join(","),
  ];

  for (const r of rows) {
    const line = [
      escapeCsvCell(r.tanggalMasuk),
      escapeCsvCell(r.nama),
      escapeCsvCell(r.nomorHp, true),
      escapeCsvCell(r.sumber),
      escapeCsvCell(r.tipeMobil),
      escapeCsvCell(r.sales),
      escapeCsvCell(r.tahap),
      escapeCsvCell(r.tanggalTestDrive),
      escapeCsvCell(r.nomorSpk, true),
      escapeCsvCell(r.tanggalSpk),
      escapeCsvCell(r.tanggalDo),
      escapeCsvCell(r.alasanLost),
      escapeCsvCell(r.waktuResponMenit),
    ].join(",");
    lines.push(line);
  }

  // UTF-8 BOM agar karakter & kolom terbaca rapi di Microsoft Excel
  const csvContent = "\uFEFF" + lines.join("\r\n");
  return Buffer.from(csvContent, "utf8");
}

export async function buildLeadsExcelBuffer(
  rows: ExportRow[],
  periodLabel: string
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ALETRA PureEleads";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Laporan Prospek");

  sheet.columns = [
    { header: EXPORT_HEADERS[0], key: "tanggalMasuk", width: 22 },
    { header: EXPORT_HEADERS[1], key: "nama", width: 24 },
    { header: EXPORT_HEADERS[2], key: "nomorHp", width: 18 },
    { header: EXPORT_HEADERS[3], key: "sumber", width: 24 },
    { header: EXPORT_HEADERS[4], key: "tipeMobil", width: 18 },
    { header: EXPORT_HEADERS[5], key: "sales", width: 22 },
    { header: EXPORT_HEADERS[6], key: "tahap", width: 15 },
    { header: EXPORT_HEADERS[7], key: "tanggalTestDrive", width: 18 },
    { header: EXPORT_HEADERS[8], key: "nomorSpk", width: 20 },
    { header: EXPORT_HEADERS[9], key: "tanggalSpk", width: 16 },
    { header: EXPORT_HEADERS[10], key: "tanggalDo", width: 16 },
    { header: EXPORT_HEADERS[11], key: "alasanLost", width: 22 },
    { header: EXPORT_HEADERS[12], key: "waktuResponMenit", width: 20 },
  ];

  // Gaya header hijau-teal
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0D9488" },
  };
  headerRow.alignment = { vertical: "middle" };
  headerRow.height = 24;

  // Paksa kolom Nomor HP & Nomor SPK bertipe Teks
  sheet.getColumn("nomorHp").numFmt = "@";
  sheet.getColumn("nomorSpk").numFmt = "@";

  for (const r of rows) {
    const added = sheet.addRow({
      tanggalMasuk: r.tanggalMasuk,
      nama: r.nama,
      nomorHp: String(r.nomorHp),
      sumber: r.sumber,
      tipeMobil: r.tipeMobil,
      sales: r.sales,
      tahap: r.tahap,
      tanggalTestDrive: r.tanggalTestDrive,
      nomorSpk: r.nomorSpk ? String(r.nomorSpk) : "",
      tanggalSpk: r.tanggalSpk,
      tanggalDo: r.tanggalDo,
      alasanLost: r.alasanLost,
      waktuResponMenit: r.waktuResponMenit ? Number(r.waktuResponMenit) : "",
    });

    // Pastikan sel Nomor HP & Nomor SPK tetap string + format teks '@'
    const phoneCell = added.getCell("nomorHp");
    phoneCell.value = String(r.nomorHp);
    phoneCell.numFmt = "@";

    const spkCell = added.getCell("nomorSpk");
    spkCell.value = r.nomorSpk ? String(r.nomorSpk) : "";
    spkCell.numFmt = "@";
  }

  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.properties.defaultRowHeight = 20;
  sheet.name = `Prospek (${periodLabel.slice(0, 18)})`.replace(/[\[\]\*\?\/\\:]/g, "-");

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
