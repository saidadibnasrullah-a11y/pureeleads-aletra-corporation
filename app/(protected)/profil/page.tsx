import { ProfileForms } from "@/components/auth/profile-forms";
import { requireProfile } from "@/lib/auth/session";

export default async function ProfilePage() {
  const profile = await requireProfile();

  return <ProfileForms profile={profile} />;
}
