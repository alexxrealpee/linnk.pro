import { NextResponse } from "next/server";
import { getAuthenticatedAdminUser } from "@/lib/admin";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Acceso restringido exclusivamente al administrador." },
      { status: 403 }
    );
  }

  const users = await db.listAllUsersForAdmin();
  return NextResponse.json({ users });
}
