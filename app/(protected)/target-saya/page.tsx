import { Target } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import { SalesTargetClient } from "@/components/targets/sales-target-client";
import { requireProfile } from "@/lib/auth/session";
import { getSalesOwnTargetData } from "@/lib/queries/monitoring";

export default async function TargetSayaPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const profile = await requireProfile(["sales"]);
  const { month } = await searchParams;
  const data = await getSalesOwnTargetData(profile.id, month);

  return (
    <div className="space-y-5">
      <PageHero
        icon={<Target className="h-5 w-5" />}
        title="Target Saya"
        badge={data.range.label}
        description="Pantau pencapaian target DO dan SPK bulanan Anda secara real-time."
      />

      <SalesTargetClient data={data} />
    </div>
  );
}
