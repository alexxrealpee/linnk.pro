import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  buildStableHardwareSignature,
  detectDeviceCategory,
  formatDayInTimeZone,
  isBotUserAgent,
  resolveSafeTimeZone,
  sha256Hex,
} from "@/lib/analytics";
import { db } from "@/lib/db";

const VISITOR_COOKIE_NAME = "linnk_vdid";
const VALID_TOKEN_RE = /^[a-zA-Z0-9_-]{16,80}$/;

function extractClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp =
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "";
  return realIp;
}

export async function POST(request: Request) {
  try {
    const ua = request.headers.get("user-agent") || "";
    if (isBotUserAgent(ua)) {
      return NextResponse.json({ ok: true, counted: false });
    }

    const body = (await request.json().catch(() => ({}))) as {
      profileId?: string;
      deviceToken?: string;
      screen?: string;
      tz?: string;
    };

    const profileId = (body.profileId || "").trim();
    if (!profileId || profileId.length > 64) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const cookieStore = await cookies();
    const cookieToken = cookieStore.get(VISITOR_COOKIE_NAME)?.value?.trim();
    const clientToken = (body.deviceToken || "").trim();

    let resolvedToken = "";
    if (cookieToken && VALID_TOKEN_RE.test(cookieToken)) {
      resolvedToken = cookieToken;
    } else if (clientToken && VALID_TOKEN_RE.test(clientToken)) {
      resolvedToken = clientToken;
    } else {
      resolvedToken = `vd_${crypto.randomBytes(16).toString("hex")}`;
    }

    const clientIp = extractClientIp(request);
    const deviceHash = sha256Hex(`dev:${resolvedToken}`);
    const netHash = clientIp
      ? sha256Hex(
          `net:${clientIp}|${buildStableHardwareSignature(ua, body.screen)}`
        )
      : "";

    const nowMs = Date.now();
    const tz = resolveSafeTimeZone(body.tz);
    const visitDay = formatDayInTimeZone(nowMs, tz);
    const deviceType = detectDeviceCategory(ua);

    const counted = await db.recordUniqueProfileVisit({
      userId: profileId,
      deviceHash,
      netHash,
      deviceType,
      visitDay,
      visitedAtMs: nowMs,
    });

    const response = NextResponse.json({ ok: true, counted });

    if (cookieToken !== resolvedToken) {
      response.cookies.set(VISITOR_COOKIE_NAME, resolvedToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 400, // 400 días
      });
    }

    return response;
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
