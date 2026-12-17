import { ProfileForms } from "@/components/auth/profile-forms";
import { requireProfile } from "@/lib/auth/session";

export default async function ProfilePage() {
  const profile = await requireProfile();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Profil Saya
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola nama tampilan, username, dan keamanan kata sandi akun Anda.
        </p>
      </div>

      <ProfileForms profile={profile} />
    </div>
  );
}
