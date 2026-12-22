import { NextResponse } from "next/server";
import { getSessionUserId, isTrustedDashboardMutation } from "@/lib/auth";
import { db } from "@/lib/db";
import { createLinkSchema, normalizeUrl } from "@/lib/validation";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const links = await db.listLinksByUser(userId);
  return NextResponse.json({ links });
}

export async function POST(request: Request) {
  if (!isTrustedDashboardMutation(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const link = await db.createLink({
      userId,
      title: parsed.data.title,
      url: normalizeUrl(parsed.data.url),
      subtitle: parsed.data.subtitle,
      icon: parsed.data.icon,
      featured: parsed.data.featured,
      active: parsed.data.active,
    });

    return NextResponse.json({ link }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No pudimos crear el enlace." },
      { status: 500 }
    );
  }
}
