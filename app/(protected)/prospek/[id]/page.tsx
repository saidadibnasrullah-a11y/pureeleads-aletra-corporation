import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { LeadDetailClient } from "@/components/leads/lead-detail-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth/session";
import { getActiveMasterOptions, getLeadDetail } from "@/lib/queries/leads";

export default async function ProspekDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const { id } = await params;

  const [detail, options] = await Promise.all([
    getLeadDetail(id),
    getActiveMasterOptions(profile.role),
  ]);

  if (!detail) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <SearchX className="h-6 w-6" />
          </div>
          <CardTitle>Prospek Tidak Ditemukan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Data prospek tidak tersedia atau Anda tidak memiliki hak akses untuk melihatnya.
          </p>
          <Link href="/prospek" className="block">
            <Button variant="outline" className="w-full">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Daftar Prospek
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <LeadDetailClient
      detail={detail}
      userRole={profile.role}
      carModels={options.carModels}
      leadSources={options.leadSources}
      lostReasons={options.lostReasons}
      activeTeam={options.activeTeam}
    />
  );
}
