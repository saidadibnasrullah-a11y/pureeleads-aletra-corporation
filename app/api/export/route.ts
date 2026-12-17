import { NextResponse, type NextRequest } from "next/server";
import { isManagerRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import {
  buildLeadsCsvBuffer,
  buildLeadsExcelBuffer,
  fetchExportRows,
  type ExportPeriodType,
} from "@/lib/export/leads-export";

const VALID_PERIODS: ExportPeriodType[] = [
  "daily",
  "weekly",
  "monthly",
  "all",
  "range",
];

export async function GET(request: NextRequest) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }
  if (!isManagerRole(profile.role)) {
    return NextResponse.json(
      { error: "Hanya Admin atau Supervisor (SPV) yang dapat mengunduh laporan." },
      { status: 403 }
    );
  }

  const sp = request.nextUrl.searchParams;
  const format = sp.get("format") === "csv" ? "csv" : "xlsx";
  const rawPeriod = sp.get("period") as ExportPeriodType | null;
  const period: ExportPeriodType =
    rawPeriod && VALID_PERIODS.includes(rawPeriod) ? rawPeriod : "monthly";

  const { rows, label, fileSlug } = await fetchExportRows({
    period,
    month: sp.get("month") ?? undefined,
    dateFrom: sp.get("dateFrom") ?? undefined,
    dateTo: sp.get("dateTo") ?? undefined,
  });

  if (format === "csv") {
    const csvBuf = buildLeadsCsvBuffer(rows);
    return new NextResponse(new Uint8Array(csvBuf), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="aletra-pureeleads-${fileSlug}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const xlsxBuf = await buildLeadsExcelBuffer(rows, label);
  return new NextResponse(new Uint8Array(xlsxBuf), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="aletra-pureeleads-${fileSlug}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
