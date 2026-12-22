import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { isValidUsername, normalizeUsername } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("username") || "";
  const username = normalizeUsername(raw);

  const check = isValidUsername(username);
  if (!check.valid) {
    return NextResponse.json({
      username,
      available: false,
      reason: check.reason,
    });
  }

  const currentUserId = await getSessionUserId();
  const available = await db.isUsernameAvailable(
    username,
    currentUserId ?? undefined
  );

  return NextResponse.json({
    username,
    available,
    reason: available ? undefined : "Este nombre de usuario ya está en uso.",
  });
}
