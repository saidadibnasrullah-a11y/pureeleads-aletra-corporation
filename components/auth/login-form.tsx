"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldAlert, User } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { loginAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema } from "@/lib/validators/auth";

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm({
  initialNotice,
  variant = "default",
}: {
  initialNotice?: string;
  variant?: "default" | "glass";
}) {
  const isGlass = variant === "glass";
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(
    initialNotice ?? null
  );
  const [popupMessage, setPopupMessage] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const triggerErrorFeedback = (message: string) => {
    setServerError(message);
    setPopupMessage(message);
    setShakeCount((c) => c + 1);
  };

  const onSubmit = (values: LoginFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const result = await loginAction(values);
      if (result && !result.ok) {
        triggerErrorFeedback(result.message);
      }
    });
  };

  const onInvalid = () => {
    setShakeCount((c) => c + 1);
  };

  const closeErrorPopup = () => {
    setPopupMessage(null);
    setTimeout(() => setFocus("password"), 50);
  };

  return (
    <>
      <form
        key={shakeCount}
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        className={`space-y-4 ${shakeCount > 0 ? "animate-shake" : ""}`}
        noValidate
      >
        {serverError && (
          <div
            role="alert"
            className={
              isGlass
                ? "animate-pop-in rounded-xl border border-rose-300/80 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-800 backdrop-blur-md dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-100"
                : "animate-pop-in rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:border-red-400/35 dark:bg-red-500/15 dark:text-red-200"
            }
          >
            {serverError}
          </div>
        )}

        <div className="space-y-1.5">
          <Label
            htmlFor="username"
            className={
              isGlass
                ? "text-xs font-semibold tracking-wide text-slate-800 dark:text-white/95"
                : undefined
            }
          >
            Username
          </Label>
          <div className="relative">
            <User
              className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
                isGlass
                  ? "text-teal-700 dark:text-emerald-300"
                  : "text-muted-foreground"
              }`}
            />
            <Input
              id="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Masukkan username"
              className={
                isGlass
                  ? "h-11 rounded-xl border-white/80 bg-white/80 pl-10 text-slate-900 placeholder:text-slate-500 shadow-sm backdrop-blur-md transition focus:border-teal-500 focus:bg-white focus-visible:ring-teal-500/30 dark:border-white/20 dark:bg-slate-900/70 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-emerald-400 dark:focus:bg-slate-900/90 dark:focus-visible:ring-emerald-400/40"
                  : "pl-10"
              }
              disabled={isPending}
              {...register("username")}
            />
          </div>
          {errors.username && (
            <p
              className={
                isGlass
                  ? "text-xs font-medium text-rose-700 dark:text-rose-300"
                  : "text-xs text-red-600 dark:text-rose-300"
              }
            >
              {errors.username.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="password"
            className={
              isGlass
                ? "text-xs font-semibold tracking-wide text-slate-800 dark:text-white/95"
                : undefined
            }
          >
            Kata Sandi
          </Label>
          <div className="relative">
            <Lock
              className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
                isGlass
                  ? "text-teal-700 dark:text-emerald-300"
                  : "text-muted-foreground"
              }`}
            />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              className={
                isGlass
                  ? "h-11 rounded-xl border-white/80 bg-white/80 pl-10 pr-12 text-slate-900 placeholder:text-slate-500 shadow-sm backdrop-blur-md transition focus:border-teal-500 focus:bg-white focus-visible:ring-teal-500/30 dark:border-white/20 dark:bg-slate-900/70 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-emerald-400 dark:focus:bg-slate-900/90 dark:focus-visible:ring-emerald-400/40"
                  : "pl-10 pr-12"
              }
              disabled={isPending}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className={
                isGlass
                  ? "absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/15 dark:hover:text-white"
                  : "absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              }
              aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p
              className={
                isGlass
                  ? "text-xs font-medium text-rose-700 dark:text-rose-300"
                  : "text-xs text-red-600 dark:text-rose-300"
              }
            >
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          variant={isGlass ? "ghost" : "default"}
          className={
            isGlass
              ? "h-11 w-full rounded-xl border border-teal-400/30 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 font-bold text-white shadow-lg shadow-teal-900/20 transition hover:bg-transparent hover:text-white hover:brightness-105 active:scale-[0.99] dark:border-emerald-200/35 dark:from-emerald-400 dark:via-teal-400 dark:to-cyan-400 dark:text-slate-950 dark:shadow-emerald-950/40 dark:hover:text-slate-950"
              : "w-full"
          }
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memeriksa akun...
            </>
          ) : (
            <>
              Masuk
              {isGlass && <ArrowRight className="h-4 w-4" />}
            </>
          )}
        </Button>
      </form>

      <ModalDialog
        open={Boolean(popupMessage)}
        onClose={closeErrorPopup}
        title="Gagal Masuk"
      >
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600 animate-bounce">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <p className="text-sm leading-relaxed text-foreground">
            {popupMessage}
          </p>
          <Button type="button" onClick={closeErrorPopup} className="w-full">
            Coba Lagi
          </Button>
        </div>
      </ModalDialog>
    </>
  );
}
