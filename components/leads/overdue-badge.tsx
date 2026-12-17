"use client";

import { AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { formatOverdueLabel, isLeadOverdue } from "@/lib/utils/sla";
import type { LeadStage } from "@/types/database";

export function OverdueBadge({
  stage,
  firstContactedAt,
  createdAt,
  isArchived = false,
}: {
  stage: LeadStage;
  firstContactedAt: string | null;
  createdAt: string;
  isArchived?: boolean;
}) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  if (
    !isLeadOverdue(
      {
        stage,
        first_contacted_at: firstContactedAt,
        created_at: createdAt,
        is_archived: isArchived,
      },
      nowMs
    )
  ) {
    return null;
  }

  return (
    <Badge
      variant="danger"
      className="gap-1 border-red-400 bg-red-600 text-white shadow-sm"
    >
      <AlertCircle className="h-3 w-3 shrink-0" />
      <span>{formatOverdueLabel(createdAt, nowMs)}</span>
    </Badge>
  );
}
