"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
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
import { cn } from "@/lib/utils/cn";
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

function getPasswordStrength(pw: string): {
  level: 0 | 1 | 2 | 3;
  label: string;
  barClass: string;
  textClass: string;
} {
  if (!pw) {
    return { level: 0, label: "", barClass: "bg-slate-200", textClass: "text-slate-400" };
  }
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  else if (pw.length >= 12) score += 1;

  if (pw.length < 8) {
    return {
      level: 1,
      label: "Minimal 8 karakter",
      barClass: "bg-amber-400",
      textClass: "text-amber-600",
    };
  }
  if (score <= 1) {
    return {
      level: 2,
      label: "Cukup kuat",
      barClass: "bg-teal-500",
      textClass: "text-teal-700",
    };
  }
  return {
    level: 3,
    label: "Sandi kuat",
    barClass: "bg-emerald-500",
    textClass: "text-emerald-700",
  };
}

export function ProfileForms({ profile }: { profile: Profile }) {
  const [isSavingProfile, startProfileTransition] = useTransition();
  const [isSavingPassword, startPasswordTransition] = useTransition();
  const [isLoggingOut, startLogoutTransition] = useTransition();
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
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

  const watchedNewPassword = passwordForm.watch("newPassword");
  const pwStrength = getPasswordStrength(watchedNewPassword);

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
        setShowCurrentPw(false);
        setShowNewPw(false);
        setShowConfirmPw(false);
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
      {/* Hero Banner Profil Eksekutif */}
      <div className="relative overflow-hidden rounded-2xl bg-aletra-header p-5 text-white shadow-lg shadow-teal-950/15 sm:px-6 sm:py-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 h-44 w-44 rounded-full bg-cyan-400/15 blur-3xl"
        />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400/25 via-teal-400/20 to-cyan-400/25 text-lg font-extrabold tracking-wide text-white shadow-inner ring-1 ring-white/25 backdrop-blur-md">
              {getInitials(profile.full_name)}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-bold tracking-tight text-white sm:text-xl">
                  {profile.full_name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-100 backdrop-blur-sm">
                  <Sparkles className="h-3 w-3 text-emerald-300" />
                  {roleLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-teal-100/80">
                <span className="font-medium text-white/90">@{profile.username}</span>
                <span aria-hidden="true" className="text-white/30">
                  •
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20" />
                  Akun Aktif · Aletra Puri
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={() => {
              startLogoutTransition(async () => {
                await logoutAction();
              });
            }}
            className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-red-300/30 bg-red-500/20 px-4 text-xs font-semibold text-red-50 backdrop-blur-sm transition-all hover:border-red-300/50 hover:bg-red-500/35 hover:text-white disabled:opacity-60 sm:w-auto"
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
          </button>
        </div>
      </div>

      {/* 2 Kartu Modern Sejajar (Muat 1 Layar Tanpa Scroll) */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Kartu 1: Informasi Akun */}
        <Card className="flex flex-col overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
          <CardHeader className="p-4 pb-2 sm:p-5 sm:pb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base">Informasi Akun</CardTitle>
                <CardDescription className="text-xs">
                  Identitas tampilan dan username masuk aplikasi.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col p-4 pt-2 sm:p-5 sm:pt-2">
            <form
              onSubmit={profileForm.handleSubmit(onSaveProfile)}
              className="flex flex-1 flex-col justify-between gap-3.5"
              noValidate
            >
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="fullName" className="text-xs font-semibold text-slate-600">
                    Nama Tampilan
                  </Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="fullName"
                      className="min-h-[40px] bg-slate-50/50 pl-10 focus:bg-white"
                      disabled={isSavingProfile}
                      {...profileForm.register("fullName")}
                    />
                  </div>
                  {profileForm.formState.errors.fullName && (
                    <p className="text-xs text-red-600">
                      {profileForm.formState.errors.fullName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="profileUsername"
                    className="text-xs font-semibold text-slate-600"
                  >
                    Username
                  </Label>
                  <div className="relative">
                    <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="profileUsername"
                      className="min-h-[40px] bg-slate-50/50 pl-10 focus:bg-white"
                      autoCapitalize="none"
                      spellCheck={false}
                      disabled={isSavingProfile}
                      {...profileForm.register("username")}
                    />
                  </div>
                  {profileForm.formState.errors.username ? (
                    <p className="text-xs text-red-600">
                      {profileForm.formState.errors.username.message}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Huruf kecil, angka, titik, underscore, atau strip tanpa spasi.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <span className="hidden text-[11px] text-slate-400 sm:inline">
                  Perubahan langsung diterapkan
                </span>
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

        {/* Kartu 2: Keamanan & Kata Sandi */}
        <Card className="flex flex-col overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-slate-800 via-teal-700 to-cyan-600" />
          <CardHeader className="p-4 pb-2 sm:p-5 sm:pb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base">Keamanan &amp; Kata Sandi</CardTitle>
                <CardDescription className="text-xs">
                  Ganti kata sandi secara berkala untuk menjaga keamanan akun.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col p-4 pt-2 sm:p-5 sm:pt-2">
            <form
              onSubmit={passwordForm.handleSubmit(onChangePassword)}
              className="flex flex-1 flex-col justify-between gap-3.5"
              noValidate
            >
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="currentPassword"
                    className="text-xs font-semibold text-slate-600"
                  >
                    Kata Sandi Lama
                  </Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="currentPassword"
                      type={showCurrentPw ? "text" : "password"}
                      placeholder="Masukkan kata sandi saat ini"
                      className="min-h-[40px] bg-slate-50/50 pl-10 pr-10 focus:bg-white"
                      autoComplete="current-password"
                      disabled={isSavingPassword}
                      {...passwordForm.register("currentPassword")}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowCurrentPw((v) => !v)}
                      aria-label={showCurrentPw ? "Sembunyikan sandi" : "Lihat sandi"}
                      className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                      {showCurrentPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {passwordForm.formState.errors.currentPassword && (
                    <p className="text-xs text-red-600">
                      {passwordForm.formState.errors.currentPassword.message}
                    </p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label
                      htmlFor="newPassword"
                      className="text-xs font-semibold text-slate-600"
                    >
                      Kata Sandi Baru
                    </Label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="newPassword"
                        type={showNewPw ? "text" : "password"}
                        placeholder="Min. 8 karakter"
                        className="min-h-[40px] bg-slate-50/50 pl-10 pr-9 focus:bg-white"
                        autoComplete="new-password"
                        disabled={isSavingPassword}
                        {...passwordForm.register("newPassword")}
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowNewPw((v) => !v)}
                        aria-label={showNewPw ? "Sembunyikan sandi" : "Lihat sandi"}
                        className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        {showNewPw ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    {passwordForm.formState.errors.newPassword && (
                      <p className="text-xs text-red-600">
                        {passwordForm.formState.errors.newPassword.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label
                      htmlFor="confirmPassword"
                      className="text-xs font-semibold text-slate-600"
                    >
                      Konfirmasi Sandi Baru
                    </Label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="confirmPassword"
                        type={showConfirmPw ? "text" : "password"}
                        placeholder="Ulangi sandi baru"
                        className="min-h-[40px] bg-slate-50/50 pl-10 pr-9 focus:bg-white"
                        autoComplete="new-password"
                        disabled={isSavingPassword}
                        {...passwordForm.register("confirmPassword")}
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowConfirmPw((v) => !v)}
                        aria-label={showConfirmPw ? "Sembunyikan sandi" : "Lihat sandi"}
                        className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        {showConfirmPw ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    {passwordForm.formState.errors.confirmPassword && (
                      <p className="text-xs text-red-600">
                        {passwordForm.formState.errors.confirmPassword.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="hidden min-w-0 flex-1 items-center gap-2 sm:flex">
                  {pwStrength.level > 0 ? (
                    <>
                      <div className="flex w-20 gap-1">
                        {[1, 2, 3].map((step) => (
                          <span
                            key={step}
                            className={cn(
                              "h-1.5 flex-1 rounded-full transition-colors",
                              pwStrength.level >= step
                                ? pwStrength.barClass
                                : "bg-slate-200"
                            )}
                          />
                        ))}
                      </div>
                      <span
                        className={cn(
                          "truncate text-[11px] font-semibold",
                          pwStrength.textClass
                        )}
                      >
                        {pwStrength.label}
                      </span>
                    </>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      Minimal 8 karakter
                    </span>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isSavingPassword}
                  className="min-h-[40px] w-full shrink-0 sm:w-auto"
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
