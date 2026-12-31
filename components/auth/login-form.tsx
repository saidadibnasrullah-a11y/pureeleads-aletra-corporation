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
                ? "animate-pop-in rounded-xl border border-rose-300/45 bg-rose-500/25 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-white backdrop-blur-md"
                : "animate-pop-in rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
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
                ? "text-xs font-semibold tracking-wide text-white/95"
                : undefined
            }
          >
            Username
          </Label>
          <div className="relative">
            <User
              className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
                isGlass ? "text-teal-700" : "text-muted-foreground"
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
                  ? "h-11 rounded-xl border-white/40 bg-white/85 pl-10 text-slate-900 placeholder:text-slate-500 shadow-sm backdrop-blur-md transition focus:border-emerald-300 focus:bg-white focus-visible:ring-emerald-300/70"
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
                  ? "text-xs font-medium text-rose-200"
                  : "text-xs text-red-600"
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
                ? "text-xs font-semibold tracking-wide text-white/95"
                : undefined
            }
          >
            Kata Sandi
          </Label>
          <div className="relative">
            <Lock
              className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
                isGlass ? "text-teal-700" : "text-muted-foreground"
              }`}
            />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              className={
                isGlass
                  ? "h-11 rounded-xl border-white/40 bg-white/85 pl-10 pr-12 text-slate-900 placeholder:text-slate-500 shadow-sm backdrop-blur-md transition focus:border-emerald-300 focus:bg-white focus-visible:ring-emerald-300/70"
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
                  ? "absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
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
                  ? "text-xs font-medium text-rose-200"
                  : "text-xs text-red-600"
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
              ? "h-11 w-full rounded-xl border border-emerald-200/40 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 font-bold text-slate-950 shadow-lg shadow-emerald-950/35 transition hover:bg-transparent hover:text-slate-950 hover:brightness-105 active:scale-[0.99]"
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
