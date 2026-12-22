import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getSessionUserId,
  isTrustedDashboardMutation,
} from "@/lib/auth";
import { db } from "@/lib/db";
import { ConflictError } from "@/lib/db/repository";
import { getDashboardProfileByUserId, toDashboardProfile } from "@/lib/profile";
import {
  isValidUsername,
  normalizeUrl,
  normalizeUsername,
  updateProfileSchema,
} from "@/lib/validation";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const profile = await getDashboardProfileByUserId(userId);
  if (!profile) {
    return NextResponse.json({ error: "Perfil no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ profile });
}

export async function PATCH(request: Request) {
  if (!isTrustedDashboardMutation(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    let cleanUsername: string | undefined;

    if (data.username !== undefined) {
      cleanUsername = normalizeUsername(data.username);
      const check = isValidUsername(cleanUsername);
      if (!check.valid) {
        return NextResponse.json({ error: check.reason }, { status: 400 });
      }
      const available = await db.isUsernameAvailable(cleanUsername, userId);
      if (!available) {
        return NextResponse.json(
          { error: `El enlace linnk.pro/${cleanUsername} ya está ocupado.` },
          { status: 409 }
        );
      }
    }

    const cleanSocials =
      data.socials !== undefined
        ? data.socials
            .map((s) => ({
              platform: s.platform,
              url: normalizeUrl(s.url),
            }))
            .filter((s) => s.url.length > 0)
        : undefined;

    const updated = await db.updateUserProfile(userId, {
      username: cleanUsername,
      displayName: data.displayName,
      bio: data.bio,
      avatarUrl: data.avatarUrl,
      avatarColor: data.avatarColor,
      backgroundImageUrl: data.backgroundImageUrl,
      qrImageUrl: data.qrImageUrl,
      customHtml: data.customHtml,
      customHtmlPosition: data.customHtmlPosition,
      profileLayout: data.profileLayout,
      themeId: data.themeId,
      buttonStyle: data.buttonStyle,
      socials: cleanSocials,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    const links = await db.listLinksByUser(updated.id);
    return NextResponse.json({ profile: toDashboardProfile(updated, links) });
  } catch (err) {
    if (err instanceof ConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: "No pudimos actualizar tu perfil." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!isTrustedDashboardMutation(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const deleted = await db.deleteUser(userId);
    await clearSessionCookie();
    if (!deleted) {
      return NextResponse.json(
        { error: "Perfil no encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "No pudimos eliminar el perfil." },
      { status: 500 }
    );
  }
}
