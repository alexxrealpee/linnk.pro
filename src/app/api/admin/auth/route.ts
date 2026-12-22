import crypto from "crypto";
import { NextResponse } from "next/server";
import { isSuperAdminEmail, SUPER_ADMIN_EMAIL } from "@/lib/admin";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifyFirebaseIdToken } from "@/lib/firebase-verify";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      idToken?: string;
    };
    const idToken = (body.idToken || "").trim();
    if (idToken.length < 20) {
      return NextResponse.json(
        { error: "Token de Google inválido." },
        { status: 400 }
      );
    }

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified.emailVerified || !isSuperAdminEmail(verified.email)) {
      return NextResponse.json(
        {
          error: `Acceso denegado. Este panel está autorizado únicamente para ${SUPER_ADMIN_EMAIL}.`,
        },
        { status: 403 }
      );
    }

    let adminUser = await db.findUserByEmail(SUPER_ADMIN_EMAIL);

    if (!adminUser) {
      const bySlug = await db.findUserByUsername("alexrealpe");
      if (bySlug) {
        adminUser = bySlug;
      } else {
        const randomHash = hashPassword(
          crypto.randomBytes(18).toString("base64url")
        );
        const created = await db.importUserProfile({
          email: SUPER_ADMIN_EMAIL,
          passwordHash: randomHash,
          username: (await db.isUsernameAvailable("alexrealpe"))
            ? "alexrealpe"
            : `admin-${crypto.randomBytes(2).toString("hex")}`,
          displayName: verified.name || "Alex Realpe",
          bio: "",
          avatarUrl: verified.picture || "",
          avatarColor: "bg-zinc-950",
          backgroundImageUrl: "",
          qrImageUrl: "",
          profileLayout: "minimal",
          themeId: "minimal",
          buttonStyle: "rounded",
          socials: [],
          links: [],
          mode: "skip",
        });
        adminUser = created.user;
      }
    }

    await setSessionCookie(adminUser.id);

    return NextResponse.json({
      ok: true,
      email: SUPER_ADMIN_EMAIL,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No pudimos verificar tu cuenta de Google.",
      },
      { status: 401 }
    );
  }
}
