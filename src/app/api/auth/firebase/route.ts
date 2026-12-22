import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  clearGooglePendingCookie,
  hashPassword,
  setGooglePendingCookie,
  setSessionCookie,
} from "@/lib/auth";
import { db } from "@/lib/db";
import { verifyFirebaseIdToken } from "@/lib/firebase-verify";
import { getDashboardProfileByUserId } from "@/lib/profile";
import {
  isValidAvatarUrl,
  isValidUsername,
  normalizeUsername,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

const firebaseAuthSchema = z.object({
  idToken: z.string().min(20, "Token de Firebase inválido."),
  intent: z.enum(["publish", "login"]).optional().default("login"),
  preferredUsername: z.string().max(40).optional(),
});

async function resolveAvailableUsername(
  email: string,
  name: string,
  preferred?: string
): Promise<string> {
  if (preferred) {
    const cleanPref = normalizeUsername(preferred);
    if (
      isValidUsername(cleanPref).valid &&
      (await db.isUsernameAvailable(cleanPref))
    ) {
      return cleanPref;
    }
  }

  const emailPrefix = email.split("@")[0] || "";
  const candidates = [
    normalizeUsername(emailPrefix),
    normalizeUsername(name.replace(/\s+/g, "")),
    normalizeUsername(name.replace(/\s+/g, "-")),
  ].filter((c) => c.length >= 3);

  const base = (candidates[0] || "usuario").slice(0, 22);
  if (isValidUsername(base).valid && (await db.isUsernameAvailable(base))) {
    return base;
  }

  for (let i = 1; i <= 25; i++) {
    const attempt = `${base}${i}`.slice(0, 30);
    if (
      isValidUsername(attempt).valid &&
      (await db.isUsernameAvailable(attempt))
    ) {
      return attempt;
    }
  }

  return `user-${crypto.randomBytes(3).toString("hex")}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = firebaseAuthSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Datos de autenticación inválidos.",
        },
        { status: 400 }
      );
    }

    const { idToken, intent, preferredUsername } = parsed.data;
    const verified = await verifyFirebaseIdToken(idToken);

    if (!verified.emailVerified) {
      return NextResponse.json(
        { error: "Tu cuenta de Google debe tener un correo verificado." },
        { status: 403 }
      );
    }

    const displayName = verified.name.slice(0, 60);
    const picture =
      verified.picture && isValidAvatarUrl(verified.picture)
        ? verified.picture
        : "";

    const existingUser = await db.findUserByEmail(verified.email);

    // Flujo de publicación desde el chat
    if (intent === "publish") {
      if (existingUser) {
        await clearGooglePendingCookie();
        await setSessionCookie(existingUser.id);
        const profile = await getDashboardProfileByUserId(existingUser.id);
        return NextResponse.json({
          ok: true,
          status: "authenticated",
          profile,
        });
      }

      await setGooglePendingCookie({
        email: verified.email,
        name: displayName,
        picture,
        sub: verified.uid,
      });

      return NextResponse.json({
        ok: true,
        status: "pending_publish",
        googleUser: {
          email: verified.email,
          name: displayName,
          picture,
        },
      });
    }

    // Flujo de login / registro directo (/login o /register)
    if (existingUser) {
      await clearGooglePendingCookie();
      await setSessionCookie(existingUser.id);
      const profile = await getDashboardProfileByUserId(existingUser.id);
      return NextResponse.json({
        ok: true,
        status: "authenticated",
        profile,
      });
    }

    const username = await resolveAvailableUsername(
      verified.email,
      displayName,
      preferredUsername
    );
    const randomPasswordHash = hashPassword(
      crypto.randomBytes(18).toString("base64url")
    );

    const created = await db.importUserProfile({
      email: verified.email,
      passwordHash: randomPasswordHash,
      username,
      displayName: displayName.length >= 2 ? displayName : username,
      bio: "",
      avatarUrl: picture,
      avatarColor: "bg-zinc-950",
      backgroundImageUrl: "",
      qrImageUrl: "",
      profileLayout: "minimal",
      themeId: "minimal",
      buttonStyle: "rounded",
      socials: [],
      links: [],
      mode: "upsert",
    });

    await clearGooglePendingCookie();
    await setSessionCookie(created.user.id);
    const profile = await getDashboardProfileByUserId(created.user.id);

    return NextResponse.json({
      ok: true,
      status: "created",
      profile,
    });
  } catch (err) {
    console.error("[firebase auth POST] Error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No pudimos verificar el inicio de sesión con Google.",
      },
      { status: 401 }
    );
  }
}
