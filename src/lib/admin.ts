import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import type { UserRecord } from "@/types";

export const SUPER_ADMIN_EMAIL = "alexxrealpee@gmail.com";

export function isSuperAdminEmail(email?: string | null): boolean {
  return (email || "").trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

export async function getAuthenticatedAdminUser(): Promise<UserRecord | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;
  const user = await db.findUserById(userId);
  if (!user) return null;
  if (!isSuperAdminEmail(user.email)) return null;
  return user;
}
