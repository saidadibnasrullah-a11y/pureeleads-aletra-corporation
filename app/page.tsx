import { redirect } from "next/navigation";
import { getRoleHomePath } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  redirect(getRoleHomePath(profile.role));
}
