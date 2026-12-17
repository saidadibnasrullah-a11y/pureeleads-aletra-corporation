"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, Lock, ShieldAlert, User } from "lucide-react";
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

export function LoginForm({ initialNotice }: { initialNotice?: string }) {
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
            className="animate-pop-in rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
          >
            {serverError}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="username">Username</Label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Masukkan username"
              className="pl-10"
              disabled={isPending}
              {...register("username")}
            />
          </div>
          {errors.username && (
            <p className="text-xs text-red-600">{errors.username.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Kata Sandi</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              className="pl-10 pr-12"
              disabled={isPending}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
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
            <p className="text-xs text-red-600">{errors.password.message}</p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memeriksa akun...
            </>
          ) : (
            "Masuk"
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
