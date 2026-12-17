"use client";

import {
  AlertTriangle,
  KeyRound,
  Loader2,
  Pencil,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createTeamMemberAction,
  renameTeamMemberAction,
  resetTeamPasswordAction,
  toggleTeamActiveAction,
} from "@/app/actions/team";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { UserRole } from "@/types/database";

export interface TeamMemberRow {
  id: string;
  full_name: string;
  username: string;
  role: UserRole;
  is_active: boolean;
  activeLeadCount: number;
}

export function TimClient({
  members,
  currentUserId,
}: {
  members: TeamMemberRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Modal Tambah Sales
  const [createOpen, setCreateOpen] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Modal Ubah Nama
  const [renameTarget, setRenameTarget] = useState<TeamMemberRow | null>(null);
  const [editFullName, setEditFullName] = useState("");

  // Modal Reset Sandi
  const [resetTarget, setResetTarget] = useState<TeamMemberRow | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  // Modal Nonaktifkan (dengan peringatan & tawaran pemindahan prospek aktif)
  const [deactivateTarget, setDeactivateTarget] =
    useState<TeamMemberRow | null>(null);
  const [transferToId, setTransferToId] = useState("");

  const activeSalesCandidates = (excludeId: string) =>
    members.filter(
      (m) => m.is_active && m.id !== excludeId && m.role === "sales"
    );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createTeamMemberAction({
        fullName: newFullName,
        username: newUsername,
        password: newPassword,
      });
      if (res.ok) {
        toast.success(res.message);
        setCreateOpen(false);
        setNewFullName("");
        setNewUsername("");
        setNewPassword("");
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    startTransition(async () => {
      const res = await renameTeamMemberAction({
        userId: renameTarget.id,
        fullName: editFullName,
      });
      if (res.ok) {
        toast.success(res.message);
        setRenameTarget(null);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    startTransition(async () => {
      const res = await resetTeamPasswordAction({
        userId: resetTarget.id,
        newPassword: resetPassword,
      });
      if (res.ok) {
        toast.success(res.message);
        setResetTarget(null);
        setResetPassword("");
      } else {
        toast.error(res.message);
      }
    });
  };

  const openDeactivateDialog = (member: TeamMemberRow) => {
    const candidates = activeSalesCandidates(member.id);
    setTransferToId(candidates[0]?.id ?? "");
    setDeactivateTarget(member);
  };

  const handleConfirmDeactivate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deactivateTarget) return;
    startTransition(async () => {
      const res = await toggleTeamActiveAction({
        userId: deactivateTarget.id,
        nextActive: false,
        transferToUserId:
          deactivateTarget.activeLeadCount > 0 && transferToId
            ? transferToId
            : undefined,
      });
      if (res.ok) {
        toast.success(res.message);
        setDeactivateTarget(null);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleReactivate = (member: TeamMemberRow) => {
    startTransition(async () => {
      const res = await toggleTeamActiveAction({
        userId: member.id,
        nextActive: true,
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
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="lg" onClick={() => setCreateOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Tambah Akun Sales
        </Button>
      </div>

      {/* Kartu Mobile */}
      <div className="space-y-3 md:hidden">
        {members.map((m) => (
          <Card key={m.id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-foreground">{m.full_name}</p>
                  <p className="text-xs text-muted-foreground">@{m.username}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline">
                    {m.role === "spv" ? "SPV" : "Sales"}
                  </Badge>
                  <Badge variant={m.is_active ? "default" : "danger"}>
                    {m.is_active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Prospek aktif dipegang:{" "}
                <strong className="text-foreground">{m.activeLeadCount}</strong>
              </p>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setRenameTarget(m);
                    setEditFullName(m.full_name);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Ubah Nama
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setResetTarget(m);
                    setResetPassword("");
                  }}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Reset Sandi
                </Button>
                {m.id !== currentUserId &&
                  (m.is_active ? (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => openDeactivateDialog(m)}
                    >
                      <UserX className="h-3.5 w-3.5" />
                      Nonaktifkan
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={isPending}
                      onClick={() => handleReactivate(m)}
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Aktifkan
                    </Button>
                  ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabel Laptop */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Prospek Aktif</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-muted/25">
                  <td className="px-4 py-3 font-semibold text-foreground">
                    {m.full_name}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    @{m.username}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline">
                      {m.role === "spv" ? "SPV" : "Sales"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={m.is_active ? "default" : "danger"}>
                      {m.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {m.activeLeadCount}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRenameTarget(m);
                          setEditFullName(m.full_name);
                        }}
                      >
                        Ubah Nama
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setResetTarget(m);
                          setResetPassword("");
                        }}
                      >
                        Reset Sandi
                      </Button>
                      {m.id !== currentUserId &&
                        (m.is_active ? (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => openDeactivateDialog(m)}
                          >
                            Nonaktifkan
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={isPending}
                            onClick={() => handleReactivate(m)}
                          >
                            Aktifkan
                          </Button>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Tambah Sales */}
      <ModalDialog
        open={createOpen}
        onClose={() => !isPending && setCreateOpen(false)}
        title="Tambah Akun Sales Baru"
        description="Sales baru dapat langsung masuk menggunakan username dan kata sandi ini."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="newFullName">Nama Lengkap *</Label>
            <Input
              id="newFullName"
              required
              placeholder="Contoh: Andi Pratama"
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="newUsername">Username *</Label>
            <Input
              id="newUsername"
              required
              autoCapitalize="none"
              placeholder="Contoh: andi.sales"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Minimal 3 karakter huruf kecil/angka tanpa spasi.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="newPass">Kata Sandi Awal *</Label>
            <Input
              id="newPass"
              type="password"
              required
              minLength={8}
              placeholder="Minimal 8 karakter"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setCreateOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Membuat Akun...
                </>
              ) : (
                "Buat Akun Sales"
              )}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Ubah Nama */}
      <ModalDialog
        open={Boolean(renameTarget)}
        onClose={() => !isPending && setRenameTarget(null)}
        title="Ubah Nama Akun"
      >
        <form onSubmit={handleRename} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="editFullName">Nama Lengkap *</Label>
            <Input
              id="editFullName"
              required
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
            />
          </div>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setRenameTarget(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan Nama"}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Reset Sandi */}
      <ModalDialog
        open={Boolean(resetTarget)}
        onClose={() => !isPending && setResetTarget(null)}
        title={`Atur Ulang Sandi: ${resetTarget?.full_name ?? ""}`}
        description="Masukkan kata sandi baru minimal 8 karakter."
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="resetPassInput">Kata Sandi Baru *</Label>
            <Input
              id="resetPassInput"
              type="password"
              required
              minLength={8}
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
            />
          </div>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setResetTarget(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Memproses..." : "Simpan Sandi Baru"}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Peringatan & Pemindahan saat Nonaktifkan Sales */}
      <ModalDialog
        open={Boolean(deactivateTarget)}
        onClose={() => !isPending && setDeactivateTarget(null)}
        title={`Nonaktifkan ${deactivateTarget?.full_name ?? ""}?`}
        description="Akun nonaktif langsung tidak bisa masuk atau mengakses data."
      >
        <form onSubmit={handleConfirmDeactivate} className="space-y-4">
          {deactivateTarget && deactivateTarget.activeLeadCount > 0 && (
            <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">
                    Masih ada {deactivateTarget.activeLeadCount} prospek aktif!
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900">
                    Sebaiknya pindahkan prospek aktif tersebut ke Sales lain agar tetap ditindaklanjuti.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="transferOnDeactivate">
                  Pindahkan prospek aktif ke:
                </Label>
                <Select
                  id="transferOnDeactivate"
                  value={transferToId}
                  onChange={(e) => setTransferToId(e.target.value)}
                >
                  <option value="">Jangan pindahkan dulu</option>
                  {activeSalesCandidates(deactivateTarget.id).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} (@{s.username})
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setDeactivateTarget(null)}
            >
              Batal
            </Button>
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending
                ? "Memproses..."
                : deactivateTarget &&
                    deactivateTarget.activeLeadCount > 0 &&
                    transferToId
                  ? "Nonaktifkan & Pindahkan"
                  : "Ya, Nonaktifkan Akun"}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
