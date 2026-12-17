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

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-teal-700">
            <UserCheck className="h-5 w-5" />
            <CardTitle>Informasi Akun</CardTitle>
          </div>
          <CardDescription>
            Perbarui nama tampilan dan username untuk masuk ke aplikasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={profileForm.handleSubmit(onSaveProfile)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Nama Tampilan</Label>
              <Input
                id="fullName"
                disabled={isSavingProfile}
                {...profileForm.register("fullName")}
              />
              {profileForm.formState.errors.fullName && (
                <p className="text-xs text-red-600">
                  {profileForm.formState.errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profileUsername">Username</Label>
              <Input
                id="profileUsername"
                autoCapitalize="none"
                spellCheck={false}
                disabled={isSavingProfile}
                {...profileForm.register("username")}
              />
              <p className="text-xs text-muted-foreground">
                Huruf kecil dan angka tanpa spasi.
              </p>
              {profileForm.formState.errors.username && (
                <p className="text-xs text-red-600">
                  {profileForm.formState.errors.username.message}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground">
              Peran akun:{" "}
              <span className="font-semibold text-foreground">
                {getProfileFullRoleLabel(profile.role, profile.job_title)}
              </span>
            </div>

            <Button type="submit" disabled={isSavingProfile} className="w-full sm:w-auto">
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
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-teal-700">
            <KeyRound className="h-5 w-5" />
            <CardTitle>Ganti Kata Sandi</CardTitle>
          </div>
          <CardDescription>
            Masukkan kata sandi lama terlebih dahulu. Kata sandi baru minimal 8 karakter.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={passwordForm.handleSubmit(onChangePassword)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="currentPassword">Kata Sandi Lama</Label>
              <Input
                id="currentPassword"
                type="password"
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

            <div className="space-y-1.5">
              <Label htmlFor="newPassword">Kata Sandi Baru</Label>
              <Input
                id="newPassword"
                type="password"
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

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Konfirmasi Kata Sandi Baru</Label>
              <Input
                id="confirmPassword"
                type="password"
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

            <Button type="submit" disabled={isSavingPassword} className="w-full sm:w-auto">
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
          </form>
        </CardContent>
      </Card>

      <Card className="border-red-200/80 lg:col-span-2">
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Keluar dari Akun
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Akhiri sesi di perangkat ini. Anda dapat masuk kembali kapan saja.
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            size="lg"
            disabled={isLoggingOut}
            onClick={() => {
              startLogoutTransition(async () => {
                await logoutAction();
              });
            }}
            className="w-full sm:w-auto"
          >
            {isLoggingOut ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Keluar...
              </>
            ) : (
              <>
                <LogOut className="h-4 w-4" />
                Keluar dari Akun
              </>
            )}
          </Button>
        </CardContent>
      </Card>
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
