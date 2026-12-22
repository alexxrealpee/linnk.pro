import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const updated = await db.incrementLinkClicks(id);
  if (!updated) {
    return NextResponse.json(
      { error: "Enlace no encontrado." },
      { status: 404 }
    );
  }
  return NextResponse.json({ clicks: updated.clicks });
}
