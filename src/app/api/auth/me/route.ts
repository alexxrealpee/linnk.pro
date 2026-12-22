import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { getDashboardProfileByUserId } from "@/lib/profile";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ profile: null }, { status: 401 });
  }
  const profile = await getDashboardProfileByUserId(userId);
  if (!profile) {
    return NextResponse.json({ profile: null }, { status: 401 });
  }
  return NextResponse.json({ profile });
}
