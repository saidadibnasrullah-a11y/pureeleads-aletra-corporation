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
      {/* Header gradasi hijau-teal */}
      <header className="bg-aletra-gradient text-white shadow-sm">
        <div className="flex h-16 w-full items-center justify-between gap-2 px-4 sm:px-6">
          <BrandLogo />
          <span className="hidden shrink-0 text-xs font-medium text-white/90 sm:inline">
            Dealer Aletra Puri
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-4">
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

          <Card className="border-border/80 shadow-md">
            <CardHeader className="space-y-2 pb-4 text-center">
              <div className="mx-auto inline-flex rounded-xl bg-aletra-gradient px-4 py-2 shadow-sm">
                <BrandLogo compact />
              </div>
              <CardTitle className="pt-2 text-xl">Masuk ke PureEleads</CardTitle>
              <CardDescription>
                Gunakan username dan kata sandi akun tim Aletra Anda.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LoginForm initialNotice={initialNotice} />
            </CardContent>
          </Card>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
