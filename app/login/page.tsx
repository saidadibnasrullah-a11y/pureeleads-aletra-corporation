import { redirect } from "next/navigation";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { AppFooter } from "@/components/layout/app-footer";
import { LoginForm } from "@/components/auth/login-form";
import { ThemeToggle } from "@/components/theme/theme-toggle";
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
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-aletra-login-aurora text-slate-900 transition-colors duration-300 dark:text-white">
      {/* Lapisan efek latar belakang aurora + grid + cahaya lembut */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="bg-aletra-grid absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_88%)] dark:opacity-35" />
        <div className="animate-float-slow absolute -left-24 -top-24 h-80 w-80 rounded-full bg-emerald-400/40 blur-3xl dark:bg-emerald-400/30 sm:h-[420px] sm:w-[420px]" />
        <div className="animate-float-reverse absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-cyan-400/40 blur-3xl dark:bg-cyan-400/30 sm:h-[400px] sm:w-[400px]" />
        <div className="animate-float-slow absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-teal-300/45 blur-3xl dark:bg-teal-300/25 sm:h-96 sm:w-96" />
        {/* Garis cahaya halus bernuansa EV */}
        <svg
          className="absolute inset-x-0 bottom-0 h-56 w-full opacity-35 dark:opacity-25"
          viewBox="0 0 1440 240"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M0 190 Q 360 110 720 160 T 1440 120"
            stroke="url(#aletra-beam-1)"
            strokeWidth="1.5"
          />
          <path
            d="M0 220 Q 420 145 840 185 T 1440 155"
            stroke="url(#aletra-beam-2)"
            strokeWidth="1"
          />
          <defs>
            <linearGradient id="aletra-beam-1" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#10b981" stopOpacity="0" />
              <stop offset="0.35" stopColor="#0d9488" stopOpacity="0.9" />
              <stop offset="0.7" stopColor="#06b6d4" stopOpacity="0.9" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="aletra-beam-2" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#2dd4bf" stopOpacity="0" />
              <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.75" />
              <stop offset="1" stopColor="#34d399" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Header transparan efek glass */}
      <header className="relative z-10 shrink-0 border-b border-white/25 bg-teal-600/80 text-white backdrop-blur-xl transition-colors dark:border-white/15 dark:bg-slate-950/45">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <BrandLogo />
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur-md sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]" />
              Dealer Aletra Puri
            </span>
            <ThemeToggle variant="header" showLabel />
          </div>
        </div>
      </header>

      {/* Konten utama terkunci 1 layar tanpa scroll */}
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-4 py-3 sm:px-6 sm:py-4">
        <section className="mx-auto w-full max-w-[430px] space-y-3">
          {!supabaseReady && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/85 p-3.5 text-sm text-amber-950 backdrop-blur-xl dark:border-amber-300/40 dark:bg-amber-500/20 dark:text-amber-50">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-200" />
              <div>
                <p className="font-semibold">Koneksi Supabase belum terpasang</p>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-900/90 dark:text-amber-100/90">
                  Buat file <code className="rounded bg-black/10 px-1 py-0.5 dark:bg-black/25">.env.local</code> dari{" "}
                  <code className="rounded bg-black/10 px-1 py-0.5 dark:bg-black/25">.env.example</code> dan isi URL serta
                  key project Supabase Anda untuk mengaktifkan login.
                </p>
              </div>
            </div>
          )}

          <div className="glass-login-card relative overflow-hidden rounded-3xl border border-white/80 shadow-[0_24px_65px_-16px_rgba(13,148,136,0.28)] ring-1 ring-inset ring-white/60 transition-colors dark:border-white/20 dark:shadow-[0_24px_70px_-15px_rgba(2,24,28,0.65)] dark:ring-white/15">
            {/* Garis kilau kaca bagian atas */}
            <div
              aria-hidden="true"
              className="pointer-events-none h-px w-full bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-white/60"
            />

            <div className="px-5 pb-6 pt-5 sm:px-7 sm:pb-7 sm:pt-6">
              <div className="mb-5 space-y-2.5 text-center">
                <div className="mx-auto inline-flex rounded-2xl border border-teal-500/25 bg-aletra-header px-4 py-1.5 shadow-md shadow-teal-900/15 dark:border-white/25 dark:bg-white/15 dark:shadow-none dark:backdrop-blur-md">
                  <BrandLogo compact />
                </div>
                <div className="space-y-1">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                    Masuk ke PureEleads
                  </h1>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Gunakan akun resmi tim Dealer Aletra Puri Anda.
                  </p>
                </div>
              </div>

              <LoginForm initialNotice={initialNotice} variant="glass" />

              <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-900/10 pt-3.5 text-[11px] font-medium text-slate-600 dark:border-white/15 dark:text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-600 dark:text-emerald-300" />
                Akses internal terenkripsi &amp; aman
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer transparan */}
      <AppFooter className="relative z-10 shrink-0 border-white/60 bg-white/45 py-3 text-slate-700 backdrop-blur-md dark:border-white/15 dark:bg-slate-950/40 dark:text-slate-300" />
    </div>
  );
}
