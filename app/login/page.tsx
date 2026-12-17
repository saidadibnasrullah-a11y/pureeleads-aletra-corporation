import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { AppFooter } from "@/components/layout/app-footer";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header eksekutif deep slate-teal */}
      <header className="border-b border-white/10 bg-aletra-header text-white shadow-md shadow-slate-950/10">
        <div className="flex h-16 w-full items-center justify-between gap-2 px-4 sm:px-6">
          <BrandLogo />
          <span className="hidden shrink-0 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-teal-50 sm:inline">
            Dealer Aletra Puri
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-5">
          {!supabaseReady && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Koneksi Supabase belum terpasang</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-800">
                  Buat file <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code> dari{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5">.env.example</code> dan isi URL serta
                  key project Supabase Anda untuk mengaktifkan login.
                </p>
              </div>
            </div>
          )}

          <Card className="overflow-hidden border-slate-200/80 shadow-2xl shadow-teal-950/10">
            <div className="relative overflow-hidden bg-aletra-header px-6 py-7 text-center text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-emerald-400/20 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-cyan-400/15 blur-2xl"
              />
              <div className="relative space-y-3">
                <div className="mx-auto inline-flex rounded-2xl border border-white/15 bg-white/10 px-4 py-2 backdrop-blur-md">
                  <BrandLogo compact />
                </div>
                <div className="space-y-1">
                  <h1 className="text-xl font-bold tracking-tight text-white">
                    Masuk ke PureEleads
                  </h1>
                  <p className="text-xs text-teal-100/80">
                    Portal manajemen prospek &amp; kinerja tim Aletra Puri.
                  </p>
                </div>
              </div>
            </div>
            <CardContent className="p-6 sm:p-7">
              <LoginForm initialNotice={initialNotice} />
            </CardContent>
          </Card>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
