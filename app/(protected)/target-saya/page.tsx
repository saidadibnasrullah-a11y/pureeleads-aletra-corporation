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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Target Saya
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pantau pencapaian target DO dan SPK bulanan Anda secara real-time.
        </p>
      </div>

      <SalesTargetClient data={data} />
    </div>
  );
}
