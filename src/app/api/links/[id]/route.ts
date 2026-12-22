import { NextResponse } from "next/server";
import { getSessionUserId, isTrustedDashboardMutation } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizeUrl, updateLinkSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTrustedDashboardMutation(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const updated = await db.updateLink(id, userId, {
      ...parsed.data,
      url: parsed.data.url !== undefined ? normalizeUrl(parsed.data.url) : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Enlace no encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ link: updated });
  } catch {
    return NextResponse.json(
      { error: "No pudimos actualizar el enlace." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTrustedDashboardMutation(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await db.deleteLink(id, userId);
  if (!deleted) {
    return NextResponse.json(
      { error: "Enlace no encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
