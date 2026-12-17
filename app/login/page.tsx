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

          <Card className="overflow-hidden border-slate-200/80 shadow-xl shadow-slate-900/[0.06]">
            <div className="h-1.5 w-full bg-aletra-gradient" />
            <CardHeader className="space-y-3 pb-4 pt-7 text-center">
              <div className="mx-auto inline-flex rounded-2xl bg-aletra-header px-5 py-2.5 shadow-md shadow-teal-950/15">
                <BrandLogo compact />
              </div>
              <div className="space-y-1 pt-1">
                <CardTitle className="text-xl font-bold tracking-tight">
                  Masuk ke PureEleads
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Portal manajemen prospek &amp; kinerja tim Aletra Puri.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pb-7">
              <LoginForm initialNotice={initialNotice} />
            </CardContent>
          </Card>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
