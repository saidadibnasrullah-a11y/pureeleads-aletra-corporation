import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  redirect(profile.role === "spv" ? "/dashboard" : "/hari-ini");
}
