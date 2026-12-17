import { Layers } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function StageShellNotice({
  title,
  description,
  stageLabel,
}: {
  title: string;
  description: string;
  stageLabel: string;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>

      <Card className="border-dashed border-teal-200 bg-teal-50/30">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-teal-700">
            <Layers className="h-5 w-5" />
            <CardTitle className="text-base">{stageLabel}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Kerangka navigasi dan perlindungan akses peran sudah aktif. Modul lengkap untuk halaman ini akan dibangun pada tahap sesuai rencana.
        </CardContent>
      </Card>
    </div>
  );
}
