import { NextResponse } from "next/server";
import { resolveSafeTimeZone } from "@/lib/analytics";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const tz = resolveSafeTimeZone(searchParams.get("tz"));
  const analytics = await db.getProfileAnalytics(userId, tz);

  return NextResponse.json({ analytics });
}
