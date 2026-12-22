import type { Metadata } from "next";
import { AdminClient, AdminLoginGate } from "@/components/AdminClient";
import { getAuthenticatedAdminUser } from "@/lib/admin";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel de Administración",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const admin = await getAuthenticatedAdminUser();

  if (!admin) {
    let currentEmail: string | null = null;
    const sessionUserId = await getSessionUserId();
    if (sessionUserId) {
      const currentUser = await db.findUserById(sessionUserId);
      currentEmail = currentUser?.email ?? null;
    }
    return <AdminLoginGate currentEmail={currentEmail} />;
  }

  const users = await db.listAllUsersForAdmin();

  return (
    <AdminClient
      initialUsers={users}
      adminId={admin.id}
      adminEmail={admin.email}
    />
  );
}
