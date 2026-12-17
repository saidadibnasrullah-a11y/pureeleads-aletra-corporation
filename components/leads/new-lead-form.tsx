"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, CheckCircle2, Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import {
  checkPhoneDuplicateAction,
  createLeadAction,
} from "@/app/actions/leads";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getProfileRoleLabel, isManagerRole } from "@/lib/auth/roles";
import { getTodayWibIso } from "@/lib/utils/date";
import { normalizePhone } from "@/lib/utils/phone";
import { createLeadSchema } from "@/lib/validators/leads";
import type { UserRole } from "@/types/database";

type FormValues = z.infer<typeof createLeadSchema>;

export function NewLeadForm({
  userRole,
  currentUserId,
  carModels,
  leadSources,
  activeTeam,
}: {
  userRole: UserRole;
  currentUserId: string;
  carModels: Array<{ id: string; name: string }>;
  leadSources: Array<{ id: string; name: string }>;
  activeTeam: Array<{
    id: string;
    full_name: string;
    role: UserRole;
    job_title?: string | null;
  }>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [checkingPhone, setCheckingPhone] = useState(false);
  const [dupMessage, setDupMessage] = useState<string | null>(null);
  const [phoneAvailable, setPhoneAvailable] = useState(false);

  const todayWib = getTodayWibIso();
  const isManager = isManagerRole(userRole);
  const salesMembers = activeTeam.filter((m) => m.role === "sales");
  const assignableMembers = salesMembers.length > 0 ? activeTeam : activeTeam;

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createLeadSchema),
    defaultValues: {
      customerName: "",
      phoneRaw: "",
      sourceId: leadSources[0]?.id ?? "",
      carModelId: carModels[0]?.id ?? "",
      ownerId: isManager ? salesMembers[0]?.id ?? currentUserId : currentUserId,
      createdDate: todayWib,
      nextFollowupDate: "",
      notes: "",
    },
  });

  const phoneValue = watch("phoneRaw");

  useEffect(() => {
    setDupMessage(null);
    setPhoneAvailable(false);

    const trimmed = phoneValue?.trim() ?? "";
    if (!trimmed) return;

    try {
      normalizePhone(trimmed);
    } catch {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setCheckingPhone(true);
      try {
        const res = await checkPhoneDuplicateAction(trimmed);
        if (cancelled) return;
        if (res.isDuplicate && res.message) {
          setDupMessage(res.message);
          setPhoneAvailable(false);
        } else {
          setDupMessage(null);
          setPhoneAvailable(true);
        }
      } finally {
        if (!cancelled) setCheckingPhone(false);
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [phoneValue]);

  const onSubmit = (values: FormValues) => {
    if (dupMessage) {
      toast.error(dupMessage);
      return;
    }

    startTransition(async () => {
      const result = await createLeadAction(values);
      if (result.ok) {
        toast.success(result.message);
        router.push(result.leadId ? `/prospek/${result.leadId}` : "/prospek");
      } else {
        if (result.message.includes("sudah terdaftar")) {
          setDupMessage(result.message);
          setPhoneAvailable(false);
        }
        toast.error(result.message);
      }
    });
  };

  return (
    <Card className="mx-auto max-w-2xl overflow-hidden">
      <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
      <CardHeader>
        <CardTitle>Formulir Prospek Baru</CardTitle>
        <CardDescription>
          Nomor HP akan dinormalkan dan diperiksa otomatis agar tidak bentrok antar Sales.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="customerName">Nama Pelanggan *</Label>
            <Input
              id="customerName"
              placeholder="Contoh: Bapak Hendra Wijaya"
              disabled={isPending}
              {...register("customerName")}
            />
            {errors.customerName && (
              <p className="text-xs text-red-600">{errors.customerName.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phoneRaw">Nomor HP / WhatsApp *</Label>
            <Input
              id="phoneRaw"
              type="tel"
              inputMode="tel"
              placeholder="Contoh: 081234567890 atau +62 812..."
              disabled={isPending}
              {...register("phoneRaw")}
            />
            {errors.phoneRaw && (
              <p className="text-xs text-red-600">{errors.phoneRaw.message}</p>
            )}

            {checkingPhone && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Memeriksa duplikat nomor...
              </p>
            )}

            {dupMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{dupMessage}</span>
              </div>
            )}

            {!checkingPhone && !dupMessage && phoneAvailable && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Nomor belum terdaftar dan siap dicatat.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sourceId">Sumber Prospek *</Label>
              <Select id="sourceId" disabled={isPending} {...register("sourceId")}>
                {leadSources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              {errors.sourceId && (
                <p className="text-xs text-red-600">{errors.sourceId.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="carModelId">Tipe Mobil Diminati *</Label>
              <Select id="carModelId" disabled={isPending} {...register("carModelId")}>
                {carModels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              {errors.carModelId && (
                <p className="text-xs text-red-600">{errors.carModelId.message}</p>
              )}
            </div>
          </div>

          {isManager && (
            <div className="space-y-1.5">
              <Label htmlFor="ownerId">Bagikan ke Sales *</Label>
              <Select id="ownerId" disabled={isPending} {...register("ownerId")}>
                {assignableMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({getProfileRoleLabel(m.role, m.job_title)})
                  </option>
                ))}
              </Select>
              {errors.ownerId && (
                <p className="text-xs text-red-600">{errors.ownerId.message}</p>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="createdDate">Tanggal Penginputan *</Label>
              <Input
                id="createdDate"
                type="date"
                required
                disabled={isPending}
                {...register("createdDate")}
              />
              {errors.createdDate && (
                <p className="text-xs text-red-600">
                  {errors.createdDate.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="nextFollowupDate">Rencana Follow-up (Opsional)</Label>
              <Input
                id="nextFollowupDate"
                type="date"
                disabled={isPending}
                {...register("nextFollowupDate")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Catatan Awal (Opsional)</Label>
            <Textarea
              id="notes"
              placeholder="Contoh: Minat L8 EV warna hitam, rencana DP 20%..."
              disabled={isPending}
              {...register("notes")}
            />
            {errors.notes && (
              <p className="text-xs text-red-600">{errors.notes.message}</p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={isPending || checkingPhone || Boolean(dupMessage)}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Simpan Prospek
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
