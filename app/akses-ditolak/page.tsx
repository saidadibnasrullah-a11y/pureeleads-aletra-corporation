import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { AppFooter } from "@/components/layout/app-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRoleHomePath } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function AccessDeniedPage() {
  const profile = await getCurrentProfile();
  const homeHref = !profile ? "/login" : getRoleHomePath(profile.role);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-white/10 bg-aletra-header text-white shadow-md shadow-slate-950/10">
        <div className="flex h-16 w-full items-center px-4 sm:px-6">
          <BrandLogo />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md text-center shadow-md">
          <CardHeader>
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <CardTitle>Akses Ditolak</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Maaf, halaman ini hanya dapat diakses oleh Admin atau Supervisor (SPV).
            </p>
            <Link href={homeHref} className="block">
              <Button className="w-full">Kembali ke Beranda</Button>
            </Link>
          </CardContent>
        </Card>
      </main>

      <AppFooter />
    </div>
  );
}
