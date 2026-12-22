import { NextResponse } from "next/server";
import { getAuthenticatedAdminUser } from "@/lib/admin";
import { isTrustedDashboardMutation } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTrustedDashboardMutation(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }

  const admin = await getAuthenticatedAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Acceso restringido exclusivamente al administrador." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!id || id === admin.id) {
    return NextResponse.json(
      { error: "No puedes eliminar tu propia cuenta de administrador desde aquí." },
      { status: 400 }
    );
  }

  const deleted = await db.deleteUser(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Perfil no encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
