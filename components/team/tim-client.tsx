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
  resetTeamPasswordAction,
  toggleTeamActiveAction,
  updateTeamMemberAction,
} from "@/app/actions/team";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  canManageUser,
  DEFAULT_SALES_JOB_TITLE,
  getProfileRoleLabel,
  isAdminRole,
  ROLE_FULL_LABELS,
  SALES_JOB_TITLES,
} from "@/lib/auth/roles";
import { cn } from "@/lib/utils/cn";
import type { SalesJobTitle, UserRole } from "@/types/database";

export interface TeamMemberRow {
  id: string;
  full_name: string;
  username: string;
  role: UserRole;
  job_title: string | null;
  is_active: boolean;
  activeLeadCount: number;
}

function getRoleBadgeClass(role: UserRole, jobTitle?: string | null): string {
  if (role === "admin") {
    return "border-indigo-300 bg-indigo-100 text-indigo-900";
  }
  if (role === "spv") {
    return "border-teal-300 bg-teal-100 text-teal-900";
  }
  if (jobTitle === "Sales Counter") {
    return "border-amber-300 bg-amber-100 text-amber-900";
  }
  return "border-sky-300 bg-sky-100 text-sky-900";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TimClient({
  members,
  currentUserId,
  currentUserRole,
}: {
  members: TeamMemberRow[];
  currentUserId: string;
  currentUserRole: UserRole;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isAdmin = isAdminRole(currentUserRole);

  // Modal Tambah Akun
  const [createOpen, setCreateOpen] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("sales");
  const [newJobTitle, setNewJobTitle] = useState<SalesJobTitle>(
    DEFAULT_SALES_JOB_TITLE
  );

  // Modal Ubah Nama / Peran / Jabatan
  const [editTarget, setEditTarget] = useState<TeamMemberRow | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("sales");
  const [editJobTitle, setEditJobTitle] = useState<SalesJobTitle>(
    DEFAULT_SALES_JOB_TITLE
  );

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

  const openEditDialog = (member: TeamMemberRow) => {
    setEditTarget(member);
    setEditFullName(member.full_name);
    setEditRole(member.role);
    setEditJobTitle(
      member.job_title === "Sales Counter"
        ? "Sales Counter"
        : DEFAULT_SALES_JOB_TITLE
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const targetRole: UserRole = isAdmin ? newRole : "sales";
      const res = await createTeamMemberAction({
        fullName: newFullName,
        username: newUsername,
        password: newPassword,
        role: targetRole,
        jobTitle: targetRole === "sales" ? newJobTitle : null,
      });
      if (res.ok) {
        toast.success(res.message);
        setCreateOpen(false);
        setNewFullName("");
        setNewUsername("");
        setNewPassword("");
        setNewRole("sales");
        setNewJobTitle(DEFAULT_SALES_JOB_TITLE);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleUpdateMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    startTransition(async () => {
      const canEditRole = isAdmin && editTarget.id !== currentUserId;
      const effectiveRole: UserRole = canEditRole ? editRole : editTarget.role;
      const res = await updateTeamMemberAction({
        userId: editTarget.id,
        fullName: editFullName,
        role: canEditRole ? editRole : undefined,
        jobTitle: effectiveRole === "sales" ? editJobTitle : null,
      });
      if (res.ok) {
        toast.success(res.message);
        setEditTarget(null);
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
        <Button size="lg" onClick={() => setCreateOpen(true)} className="w-full sm:w-auto">
          <UserPlus className="h-4 w-4" />
          {isAdmin ? "Tambah Akun Baru" : "Tambah Akun Sales"}
        </Button>
      </div>

      {/* Kartu Mobile */}
      <div className="space-y-3 md:hidden">
        {members.map((m) => {
          const manageable = canManageUser(currentUserRole, m.role);
          const canChangeRole = isAdmin && m.id !== currentUserId;
          return (
            <Card key={m.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-xs font-bold text-teal-800 ring-1 ring-teal-200/80">
                      {getInitials(m.full_name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">
                        {m.full_name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        @{m.username}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                    <Badge
                      variant="outline"
                      className={cn(getRoleBadgeClass(m.role, m.job_title))}
                    >
                      {getProfileRoleLabel(m.role, m.job_title)}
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

                {manageable ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditDialog(m)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {canChangeRole || m.role === "sales" ? "Ubah Akun" : "Ubah Nama"}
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
                    {isAdmin &&
                      m.id !== currentUserId &&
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
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {m.id === currentUserId
                      ? "Akun Anda (kelola di menu Profil)"
                      : "Tidak dapat diubah"}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Tabel Laptop */}
      <Card className="hidden overflow-hidden md:block">
        <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Peran / Keterangan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Prospek Aktif</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {members.map((m) => {
                const manageable = canManageUser(currentUserRole, m.role);
                const canChangeRole = isAdmin && m.id !== currentUserId;
                return (
                  <tr key={m.id} className="transition-colors hover:bg-teal-50/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-teal-800 ring-1 ring-slate-200/80">
                          {getInitials(m.full_name)}
                        </span>
                        <span className="font-semibold text-foreground">
                          {m.full_name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      @{m.username}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={cn(getRoleBadgeClass(m.role, m.job_title))}
                      >
                        {getProfileRoleLabel(m.role, m.job_title)}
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
                      {manageable ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditDialog(m)}
                          >
                            {canChangeRole || m.role === "sales" ? "Ubah Akun" : "Ubah Nama"}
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
                          {isAdmin &&
                            m.id !== currentUserId &&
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
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {m.id === currentUserId ? "Akun Anda" : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Tambah Akun */}
      <ModalDialog
        open={createOpen}
        onClose={() => !isPending && setCreateOpen(false)}
        title={isAdmin ? "Tambah Akun Pengguna Baru" : "Tambah Akun Sales Baru"}
        description="Pengguna baru dapat langsung masuk menggunakan username dan kata sandi ini."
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
          {isAdmin && (
            <div className="space-y-1.5">
              <Label htmlFor="newRole">Peran Akun *</Label>
              <Select
                id="newRole"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
              >
                <option value="sales">{ROLE_FULL_LABELS.sales}</option>
                <option value="spv">{ROLE_FULL_LABELS.spv}</option>
                <option value="admin">{ROLE_FULL_LABELS.admin}</option>
              </Select>
            </div>
          )}
          {(!isAdmin || newRole === "sales") && (
            <div className="space-y-1.5">
              <Label htmlFor="newJobTitle">Keterangan Sales *</Label>
              <Select
                id="newJobTitle"
                value={newJobTitle}
                onChange={(e) =>
                  setNewJobTitle(e.target.value as SalesJobTitle)
                }
              >
                {SALES_JOB_TITLES.map((title) => (
                  <option key={title} value={title}>
                    {title}
                  </option>
                ))}
              </Select>
            </div>
          )}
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
              ) : isAdmin ? (
                "Buat Akun"
              ) : (
                "Buat Akun Sales"
              )}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Ubah Nama / Peran / Jabatan */}
      <ModalDialog
        open={Boolean(editTarget)}
        onClose={() => !isPending && setEditTarget(null)}
        title={
          (isAdmin && editTarget?.id !== currentUserId) ||
          editTarget?.role === "sales"
            ? "Ubah Data Akun"
            : "Ubah Nama Akun"
        }
      >
        <form onSubmit={handleUpdateMember} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="editFullName">Nama Lengkap *</Label>
            <Input
              id="editFullName"
              required
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
            />
          </div>
          {isAdmin && editTarget && editTarget.id !== currentUserId && (
            <div className="space-y-1.5">
              <Label htmlFor="editRole">Peran Akun *</Label>
              <Select
                id="editRole"
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
              >
                <option value="sales">{ROLE_FULL_LABELS.sales}</option>
                <option value="spv">{ROLE_FULL_LABELS.spv}</option>
                <option value="admin">{ROLE_FULL_LABELS.admin}</option>
              </Select>
            </div>
          )}
          {editTarget &&
            ((isAdmin && editTarget.id !== currentUserId
              ? editRole
              : editTarget.role) === "sales") && (
              <div className="space-y-1.5">
                <Label htmlFor="editJobTitle">Keterangan Sales *</Label>
                <Select
                  id="editJobTitle"
                  value={editJobTitle}
                  onChange={(e) =>
                    setEditJobTitle(e.target.value as SalesJobTitle)
                  }
                >
                  {SALES_JOB_TITLES.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setEditTarget(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan Perubahan"}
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

      {/* Modal Peringatan & Pemindahan saat Nonaktifkan Akun */}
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
