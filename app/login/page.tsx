import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { AppFooter } from "@/components/layout/app-footer";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent } from "@/components/ui/card";
import { getRoleHomePath } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const profile = await getCurrentProfile();
  if (profile) {
    redirect(getRoleHomePath(profile.role));
  }

  const params = await searchParams;
  const supabaseReady = hasSupabaseEnv();
  const initialNotice =
    params.status === "nonaktif"
      ? "Akun Anda sedang dinonaktifkan. Hubungi Admin atau Supervisor."
      : params.status === "env_error" || params.status === "conn_error"
        ? "Koneksi ke server Supabase gagal. Periksa kembali Environment Variables di Vercel (pastikan NEXT_PUBLIC_SUPABASE_URL diawali https:// tanpa /rest/v1/ dan ANON_KEY sesuai)."
        : undefined;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-background">
      {/* Header cerah Aletra */}
      <header className="shrink-0 border-b border-white/15 bg-aletra-header text-white shadow-md shadow-teal-900/15">
        <div className="flex h-14 w-full items-center justify-between gap-2 px-4 sm:px-6">
          <BrandLogo />
          <span className="hidden shrink-0 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-white sm:inline">
            Dealer Aletra Puri
          </span>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 items-center justify-center px-4 py-3 sm:py-4">
        <div className="w-full max-w-md space-y-3">
          {!supabaseReady && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Koneksi Supabase belum terpasang</p>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
                  Buat file <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code> dari{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5">.env.example</code> dan isi URL serta
                  key project Supabase Anda untuk mengaktifkan login.
                </p>
              </div>
            </div>
          )}

          <Card className="overflow-hidden border-slate-200 shadow-2xl shadow-teal-900/10">
            <div className="relative overflow-hidden bg-aletra-header px-5 py-5 text-center text-white sm:px-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-emerald-300/25 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 -left-10 h-28 w-28 rounded-full bg-cyan-300/20 blur-2xl"
              />
              <div className="relative space-y-2.5">
                <div className="mx-auto inline-flex rounded-2xl border border-white/25 bg-white/15 px-4 py-1.5 backdrop-blur-md">
                  <BrandLogo compact />
                </div>
                <div className="space-y-0.5">
                  <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                    Masuk ke PureEleads
                  </h1>
                  <p className="text-xs font-medium text-white/90">
                    Portal manajemen prospek &amp; kinerja tim Aletra Puri.
                  </p>
                </div>
              </div>
            </div>
            <CardContent className="p-5 sm:p-6">
              <LoginForm initialNotice={initialNotice} />
            </CardContent>
          </Card>
        </div>
      </main>

      <AppFooter className="shrink-0 py-3" />
    </div>
  );
}
