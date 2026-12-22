import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import { getSessionUserId } from "@/lib/auth";
import { getDashboardProfileByUserId } from "@/lib/profile";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const userId = await getSessionUserId();
  if (!userId) {
    redirect("/login");
  }

  const profile = await getDashboardProfileByUserId(userId);
  if (!profile) {
    redirect("/login");
  }

  return <DashboardClient initialProfile={profile} />;
}
