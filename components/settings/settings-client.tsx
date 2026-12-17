"use client";

import { Check, Loader2, Pencil, Plus, Power } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  addMasterItemAction,
  renameMasterItemAction,
  toggleMasterItemAction,
  type MasterTable,
} from "@/app/actions/settings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface MasterRow {
  id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
}

const SECTIONS: Array<{
  table: MasterTable;
  title: string;
  description: string;
  placeholder: string;
}> = [
  {
    table: "car_models",
    title: "Tipe Mobil Aletra",
    description:
      "Daftar model mobil yang tampil di formulir prospek baru. Item lama cukup dinonaktifkan agar histori tidak rusak.",
    placeholder: "Contoh: Aletra L9 EV",
  },
  {
    table: "lead_sources",
    title: "Sumber Prospek",
    description:
      "Daftar saluran datangnya prospek untuk analisis efektivitas sumber.",
    placeholder: "Contoh: Event Mall Puri",
  },
  {
    table: "lost_reasons",
    title: "Alasan Lost",
    description:
      "Pilihan wajib ketika Sales, SPV, atau Admin menandai prospek menjadi Lost.",
    placeholder: "Contoh: Jarak dealer jauh",
  },
];

export function SettingsClient({
  carModels,
  leadSources,
  lostReasons,
}: {
  carModels: MasterRow[];
  leadSources: MasterRow[];
  lostReasons: MasterRow[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<MasterTable>("car_models");
  const [newNames, setNewNames] = useState<Record<MasterTable, string>>({
    car_models: "",
    lead_sources: "",
    lost_reasons: "",
  });
  const [renameModal, setRenameModal] = useState<{
    table: MasterTable;
    id: string;
    name: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const itemsByTable: Record<MasterTable, MasterRow[]> = {
    car_models: carModels,
    lead_sources: leadSources,
    lost_reasons: lostReasons,
  };

  const currentSection = SECTIONS.find((s) => s.table === activeTab)!;
  const currentItems = itemsByTable[activeTab];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newNames[activeTab];
    startTransition(async () => {
      const res = await addMasterItemAction({ table: activeTab, name });
      if (res.ok) {
        toast.success(res.message);
        setNewNames((prev) => ({ ...prev, [activeTab]: "" }));
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameModal) return;
    startTransition(async () => {
      const res = await renameMasterItemAction(renameModal);
      if (res.ok) {
        toast.success(res.message);
        setRenameModal(null);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleToggle = (table: MasterTable, item: MasterRow) => {
    startTransition(async () => {
      const res = await toggleMasterItemAction({
        table,
        id: item.id,
        isActive: !item.is_active,
      });
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="space-y-5">
      {/* Tab Kategori */}
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((sec) => (
          <button
            key={sec.table}
            type="button"
            onClick={() => setActiveTab(sec.table)}
            className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold transition ${
              activeTab === sec.table
                ? "border-teal-600 bg-aletra-gradient text-white shadow-sm"
                : "border-border bg-white text-foreground hover:bg-muted"
            }`}
          >
            {sec.title} ({itemsByTable[sec.table].length})
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
        <CardHeader>
          <CardTitle className="text-base">{currentSection.title}</CardTitle>
          <CardDescription>{currentSection.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={handleAdd}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <Input
              placeholder={currentSection.placeholder}
              value={newNames[activeTab]}
              onChange={(e) =>
                setNewNames((prev) => ({
                  ...prev,
                  [activeTab]: e.target.value,
                }))
              }
              disabled={isPending}
              required
            />
            <Button type="submit" disabled={isPending} className="shrink-0">
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Tambah Baru
            </Button>
          </form>

          <div className="divide-y divide-border rounded-xl border border-border bg-white">
            {currentItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`text-sm font-semibold ${
                      item.is_active
                        ? "text-foreground"
                        : "text-muted-foreground line-through"
                    }`}
                  >
                    {item.name}
                  </span>
                  <Badge variant={item.is_active ? "default" : "outline"}>
                    {item.is_active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() =>
                      setRenameModal({
                        table: activeTab,
                        id: item.id,
                        name: item.name,
                      })
                    }
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Ubah Nama
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={item.is_active ? "ghost" : "secondary"}
                    disabled={isPending}
                    onClick={() => handleToggle(activeTab, item)}
                  >
                    {item.is_active ? (
                      <>
                        <Power className="h-3.5 w-3.5 text-red-600" />
                        Nonaktifkan
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Aktifkan
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <ModalDialog
        open={Boolean(renameModal)}
        onClose={() => !isPending && setRenameModal(null)}
        title="Ubah Nama Pilihan"
      >
        <form onSubmit={handleRename} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="renameMasterInput">Nama Baru *</Label>
            <Input
              id="renameMasterInput"
              required
              value={renameModal?.name ?? ""}
              onChange={(e) =>
                setRenameModal((prev) =>
                  prev ? { ...prev, name: e.target.value } : null
                )
              }
            />
          </div>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setRenameModal(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan Nama"}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
