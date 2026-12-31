import { redirect } from "next/navigation";
import { AlertCircle, Clock, ShieldCheck, Sparkles, TrendingUp, Users } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { AppFooter } from "@/components/layout/app-footer";
import { LoginForm } from "@/components/auth/login-form";
import { getRoleHomePath } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { hasSupabaseEnv } from "@/lib/supabase/env";

const LOGIN_HIGHLIGHTS = [
  {
    icon: Clock,
    title: "SLA Respons 1 Hari",
    desc: "Pantau tindak lanjut prospek agar selalu tepat waktu.",
  },
  {
    icon: TrendingUp,
    title: "Pipeline Real-time",
    desc: "Lacak Leads, Prospek, Test Drive, SPK hingga DO.",
  },
  {
    icon: Users,
    title: "Sinergi Tim Puri",
    desc: "Terhubung langsung untuk Admin, SPV & Sales.",
  },
] as const;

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
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-aletra-login-aurora text-white">
      {/* Lapisan efek latar belakang aurora + grid + cahaya lembut */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="bg-aletra-grid absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_88%)]" />
        <div className="animate-float-slow absolute -left-24 -top-24 h-80 w-80 rounded-full bg-emerald-400/35 blur-3xl sm:h-[420px] sm:w-[420px]" />
        <div className="animate-float-reverse absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-cyan-400/35 blur-3xl sm:h-[400px] sm:w-[400px]" />
        <div className="animate-float-slow absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-teal-300/30 blur-3xl sm:h-96 sm:w-96" />
        {/* Garis cahaya halus bernuansa EV */}
        <svg
          className="absolute inset-x-0 bottom-0 h-56 w-full opacity-25"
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
              <stop stopColor="#34d399" stopOpacity="0" />
              <stop offset="0.35" stopColor="#5eead4" stopOpacity="0.9" />
              <stop offset="0.7" stopColor="#38bdf8" stopOpacity="0.9" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="aletra-beam-2" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#2dd4bf" stopOpacity="0" />
              <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="1" stopColor="#34d399" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Header transparan efek glass */}
      <header className="relative z-10 shrink-0 border-b border-white/15 bg-white/[0.08] backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <BrandLogo />
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/95 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]" />
            Dealer Aletra Puri
          </span>
        </div>
      </header>

      {/* Konten utama terkunci 1 layar tanpa scroll */}
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-4 py-3 sm:px-6 sm:py-4">
        <div className="mx-auto grid w-full max-w-5xl items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          {/* Panel kiri: Brand showcase transparan (desktop) */}
          <section className="hidden flex-col space-y-6 lg:flex">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-emerald-100 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              Portal Manajemen Prospek EV
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-white xl:text-4xl">
                Kelola Prospek{" "}
                <span className="bg-gradient-to-r from-emerald-200 via-teal-100 to-cyan-200 bg-clip-text text-transparent">
                  Aletra Puri
                </span>{" "}
                Lebih Cepat &amp; Terukur
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-white/80">
                Pantau seluruh perjalanan pelanggan dari leads awal, test drive,
                hingga delivery order dalam satu dashboard terpadu.
              </p>
            </div>

            <div className="grid gap-3">
              {LOGIN_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-center gap-3.5 rounded-2xl border border-white/20 bg-white/[0.09] px-4 py-3 backdrop-blur-xl transition hover:bg-white/[0.14]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-gradient-to-br from-emerald-400/30 to-cyan-400/25 text-emerald-100">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        {item.title}
                      </p>
                      <p className="text-xs text-white/75">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Panel kanan: Kartu login efek kaca transparan */}
          <section className="mx-auto w-full max-w-[420px] space-y-3 lg:ml-auto lg:mr-0">
            {!supabaseReady && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-300/40 bg-amber-500/20 p-3.5 text-sm text-amber-50 backdrop-blur-xl">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-200" />
                <div>
                  <p className="font-semibold">Koneksi Supabase belum terpasang</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-amber-100/90">
                    Buat file <code className="rounded bg-black/20 px-1 py-0.5">.env.local</code> dari{" "}
                    <code className="rounded bg-black/20 px-1 py-0.5">.env.example</code> dan isi URL serta
                    key project Supabase Anda untuk mengaktifkan login.
                  </p>
                </div>
              </div>
            )}

            <div className="glass-login-card relative overflow-hidden rounded-3xl border border-white/30 shadow-[0_24px_70px_-15px_rgba(2,24,28,0.55)] ring-1 ring-inset ring-white/20">
              {/* Garis kilau kaca bagian atas */}
              <div
                aria-hidden="true"
                className="pointer-events-none h-px w-full bg-gradient-to-r from-transparent via-white/75 to-transparent"
              />

              <div className="px-5 pb-6 pt-5 sm:px-7 sm:pb-7 sm:pt-6">
                <div className="mb-5 space-y-2.5 text-center">
                  <div className="mx-auto inline-flex rounded-2xl border border-white/30 bg-white/15 px-4 py-1.5 shadow-sm backdrop-blur-md">
                    <BrandLogo compact />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                      Masuk ke PureEleads
                    </h2>
                    <p className="text-xs font-medium text-white/80">
                      Gunakan akun resmi tim Dealer Aletra Puri Anda.
                    </p>
                  </div>
                </div>

                <LoginForm initialNotice={initialNotice} variant="glass" />

                <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-white/15 pt-3.5 text-[11px] font-medium text-white/70">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                  Akses internal terenkripsi &amp; aman
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer transparan */}
      <AppFooter className="relative z-10 shrink-0 border-white/15 bg-white/[0.06] py-3 text-white/80 backdrop-blur-md" />
    </div>
  );
}
