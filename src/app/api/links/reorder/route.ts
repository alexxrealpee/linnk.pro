import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserId, isTrustedDashboardMutation } from "@/lib/auth";
import { db } from "@/lib/db";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function PUT(request: Request) {
  if (!isTrustedDashboardMutation(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Lista de orden inválida." },
        { status: 400 }
      );
    }

    const links = await db.reorderLinks(userId, parsed.data.orderedIds);
    return NextResponse.json({ links });
  } catch {
    return NextResponse.json(
      { error: "No pudimos reordenar los enlaces." },
      { status: 500 }
    );
  }
}
