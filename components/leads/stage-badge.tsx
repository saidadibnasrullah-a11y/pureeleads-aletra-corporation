import { Badge } from "@/components/ui/badge";
import { LEAD_STAGE_META, type LeadStage } from "@/types/database";

export function StageBadge({ stage }: { stage: LeadStage }) {
  const meta = LEAD_STAGE_META[stage];
  return <Badge className={meta.badgeClass}>{meta.label}</Badge>;
}
