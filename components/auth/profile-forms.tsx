"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Save,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import {
  changePasswordAction,
  logoutAction,
  updateProfileAction,
} from "@/app/actions/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getProfileFullRoleLabel } from "@/lib/auth/roles";
import { changePasswordSchema, updateProfileSchema } from "@/lib/validators/auth";
import type { Profile } from "@/types/database";

type ProfileFormValues = z.infer<typeof updateProfileSchema>;
type PasswordFormValues = z.infer<typeof changePasswordSchema>;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileForms({ profile }: { profile: Profile }) {
  const [isSavingProfile, startProfileTransition] = useTransition();
  const [isSavingPassword, startPasswordTransition] = useTransition();
  const [isLoggingOut, startLogoutTransition] = useTransition();
  const [feedbackModal, setFeedbackModal] = useState<{
    kind: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      fullName: profile.full_name,
      username: profile.username,
    },
  });

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSaveProfile = (values: ProfileFormValues) => {
    startProfileTransition(async () => {
      const result = await updateProfileAction(values);
      if (result.ok) {
        setFeedbackModal({
          kind: "success",
          title: "Profil Diperbarui",
          message: result.message,
        });
      } else {
        setFeedbackModal({
          kind: "error",
          title: "Gagal Menyimpan Profil",
          message: result.message,
        });
      }
    });
  };

  const onChangePassword = (values: PasswordFormValues) => {
    startPasswordTransition(async () => {
      const result = await changePasswordAction(values);
      if (result.ok) {
        passwordForm.reset();
        setFeedbackModal({
          kind: "success",
          title: "Kata Sandi Diperbarui",
          message: result.message,
        });
      } else {
        setFeedbackModal({
          kind: "error",
          title: "Gagal Mengubah Sandi",
          message: result.message,
        });
      }
    });
  };

  const roleLabel = getProfileFullRoleLabel(profile.role, profile.job_title);

  return (
    <div className="space-y-4">
      {/* Header Profil Ringkas + Tombol Keluar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-aletra-header text-sm font-bold tracking-wide text-emerald-100 shadow-sm">
              {getInitials(profile.full_name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-bold tracking-tight text-foreground sm:text-xl">
                  {profile.full_name}
                </h1>
                <Badge>{roleLabel}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                @{profile.username} · Kelola informasi akun &amp; kata sandi Anda
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isLoggingOut}
            onClick={() => {
              startLogoutTransition(async () => {
                await logoutAction();
              });
            }}
            className="w-full shrink-0 sm:w-auto"
          >
            {isLoggingOut ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Keluar...
              </>
            ) : (
              <>
                <LogOut className="h-3.5 w-3.5" />
                Keluar dari Akun
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* 2 Kartu Sejajar Ringkas (Muat 1 Layar Tanpa Scroll) */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader className="p-4 pb-2 sm:p-5 sm:pb-3">
            <div className="flex items-center gap-2 text-teal-700">
              <UserCheck className="h-4 w-4" />
              <CardTitle className="text-base">Informasi Akun</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Perbarui nama tampilan dan username login Anda.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col p-4 pt-2 sm:p-5 sm:pt-2">
            <form
              onSubmit={profileForm.handleSubmit(onSaveProfile)}
              className="flex flex-1 flex-col justify-between gap-3"
              noValidate
            >
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="fullName" className="text-xs">
                    Nama Tampilan
                  </Label>
                  <Input
                    id="fullName"
                    className="min-h-[40px]"
                    disabled={isSavingProfile}
                    {...profileForm.register("fullName")}
                  />
                  {profileForm.formState.errors.fullName && (
                    <p className="text-xs text-red-600">
                      {profileForm.formState.errors.fullName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="profileUsername" className="text-xs">
                    Username
                  </Label>
                  <Input
                    id="profileUsername"
                    className="min-h-[40px]"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={isSavingProfile}
                    {...profileForm.register("username")}
                  />
                  {profileForm.formState.errors.username ? (
                    <p className="text-xs text-red-600">
                      {profileForm.formState.errors.username.message}
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Huruf kecil, angka, titik, garis bawah, atau tanda hubung tanpa spasi.
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={isSavingProfile}
                  className="min-h-[40px] w-full sm:w-auto"
                >
                  {isSavingProfile ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Simpan Profil
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader className="p-4 pb-2 sm:p-5 sm:pb-3">
            <div className="flex items-center gap-2 text-teal-700">
              <KeyRound className="h-4 w-4" />
              <CardTitle className="text-base">Ganti Kata Sandi</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Masukkan kata sandi lama, lalu buat kata sandi baru minimal 8 karakter.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col p-4 pt-2 sm:p-5 sm:pt-2">
            <form
              onSubmit={passwordForm.handleSubmit(onChangePassword)}
              className="flex flex-1 flex-col justify-between gap-3"
              noValidate
            >
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="currentPassword" className="text-xs">
                    Kata Sandi Lama
                  </Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    className="min-h-[40px]"
                    autoComplete="current-password"
                    disabled={isSavingPassword}
                    {...passwordForm.register("currentPassword")}
                  />
                  {passwordForm.formState.errors.currentPassword && (
                    <p className="text-xs text-red-600">
                      {passwordForm.formState.errors.currentPassword.message}
                    </p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="newPassword" className="text-xs">
                      Kata Sandi Baru
                    </Label>
                    <Input
                      id="newPassword"
                      type="password"
                      className="min-h-[40px]"
                      autoComplete="new-password"
                      disabled={isSavingPassword}
                      {...passwordForm.register("newPassword")}
                    />
                    {passwordForm.formState.errors.newPassword && (
                      <p className="text-xs text-red-600">
                        {passwordForm.formState.errors.newPassword.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="confirmPassword" className="text-xs">
                      Konfirmasi Sandi Baru
                    </Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      className="min-h-[40px]"
                      autoComplete="new-password"
                      disabled={isSavingPassword}
                      {...passwordForm.register("confirmPassword")}
                    />
                    {passwordForm.formState.errors.confirmPassword && (
                      <p className="text-xs text-red-600">
                        {passwordForm.formState.errors.confirmPassword.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={isSavingPassword}
                  className="min-h-[40px] w-full sm:w-auto"
                >
                  {isSavingPassword ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memperbarui...
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" />
                      Ubah Kata Sandi
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <ModalDialog
        open={Boolean(feedbackModal)}
        onClose={() => setFeedbackModal(null)}
        title={feedbackModal?.title ?? ""}
      >
        <div className="flex flex-col items-center space-y-4 text-center">
          {feedbackModal?.kind === "success" ? (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 animate-pop-in">
              <CheckCircle2 className="h-7 w-7" />
            </div>
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600 animate-bounce">
              <ShieldAlert className="h-7 w-7" />
            </div>
          )}
          <p className="text-sm leading-relaxed text-foreground">
            {feedbackModal?.message}
          </p>
          <Button
            type="button"
            onClick={() => setFeedbackModal(null)}
            className="w-full"
          >
            Oke
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
