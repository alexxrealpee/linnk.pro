import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth";
import { db, getActiveStorageMode } from "@/lib/db";
import { AVATAR_GRADIENTS } from "@/lib/themes";
import {
  isValidAvatarUrl,
  isValidMediaImageUrl,
  isValidSafeUrl,
  isValidUsername,
  normalizeUrl,
  normalizeUsername,
} from "@/lib/validation";
import type {
  ButtonStyle,
  SocialLink,
  SocialPlatform,
  ThemeId,
} from "@/types";

export const dynamic = "force-dynamic";

const ALLOWED_THEMES = new Set<ThemeId>([
  "minimal",
  "obsidian",
  "aurora",
  "sunset",
  "forest",
  "midnight",
  "paper",
  "ocean",
]);

const ALLOWED_BUTTON_STYLES = new Set<ButtonStyle>([
  "pill",
  "rounded",
  "sharp",
  "outline",
  "shadow",
]);

const ALLOWED_SOCIALS = new Set<SocialPlatform>([
  "instagram",
  "twitter",
  "tiktok",
  "youtube",
  "linkedin",
  "github",
  "whatsapp",
  "email",
  "website",
]);

const ALLOWED_AVATAR_COLORS = AVATAR_GRADIENTS.map((g) => g.className);
const ALLOWED_AVATAR_COLOR_SET = new Set(ALLOWED_AVATAR_COLORS);

const importBatchSchema = z.object({
  mode: z.enum(["skip", "upsert"]).optional().default("skip"),
  defaultPassword: z.string().max(100).optional(),
  profiles: z
    .array(
      z.object({
        username: z.string().min(1).max(120),
        displayName: z.string().max(120).optional().default(""),
        email: z.string().max(255).optional().default(""),
        password: z.string().max(100).optional(),
        bio: z.string().max(500).optional().default(""),
        avatarUrl: z.string().max(600000).optional().default(""),
        avatarColor: z.string().max(60).optional().default(""),
        backgroundImageUrl: z.string().max(1500000).optional().default(""),
        qrImageUrl: z.string().max(1500000).optional().default(""),
        themeId: z.string().max(32).optional().default("minimal"),
        buttonStyle: z.string().max(32).optional().default("rounded"),
        socials: z
          .array(
            z.object({
              platform: z.string().max(32),
              url: z.string().max(500),
            })
          )
          .max(30)
          .optional()
          .default([]),
        links: z
          .array(
            z.object({
              title: z.string().max(200).optional().default(""),
              url: z.string().max(1000),
              subtitle: z.string().max(300).optional().default(""),
              icon: z.string().max(16).optional().default("🔗"),
              featured: z.boolean().optional().default(false),
              active: z.boolean().optional().default(true),
            })
          )
          .max(100)
          .optional()
          .default([]),
      })
    )
    .min(1, "Envía al menos un perfil para importar.")
    .max(30, "Máximo 30 perfiles por lote."),
});

function verifyMigrationAuth(request: Request): NextResponse | null {
  const secret = process.env.MIGRATION_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      {
        error:
          "MIGRATION_SECRET no está configurado en el servidor. Agrégalo en las variables de entorno de Hostinger.",
      },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const headerToken =
    bearerToken || (request.headers.get("x-migration-secret") || "").trim();

  if (!headerToken) {
    return NextResponse.json(
      { error: "Falta el token de migración (Authorization: Bearer ...)." },
      { status: 401 }
    );
  }

  const expectedBuf = Buffer.from(secret);
  const receivedBuf = Buffer.from(headerToken);
  if (
    expectedBuf.length !== receivedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, receivedBuf)
  ) {
    return NextResponse.json(
      { error: "Token de migración inválido." },
      { status: 401 }
    );
  }

  return null;
}

function pickAvatarColor(username: string, requested?: string): string {
  if (requested && ALLOWED_AVATAR_COLOR_SET.has(requested)) {
    return requested;
  }
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  }
  return ALLOWED_AVATAR_COLORS[hash % ALLOWED_AVATAR_COLORS.length];
}

function generateTempPassword(): string {
  return `Lnk!${crypto.randomBytes(6).toString("base64url")}`;
}

export async function GET(request: Request) {
  const authError = verifyMigrationAuth(request);
  if (authError) return authError;

  try {
    await db.isUsernameAvailable("__linnk_connection_test__");
    return NextResponse.json({
      ok: true,
      apiVersion: "1.1.1",
      supportsBackgroundAndQr: true,
      storage: getActiveStorageMode(),
      message: "Conexión exitosa con linnk.pro (soporte Fondo + QR activo).",
    });
  } catch (err) {
    console.error("[import GET] DB check failed:", err);
    return NextResponse.json(
      {
        ok: false,
        storage: getActiveStorageMode(),
        error: "Conectado a la app, pero falló la consulta a la base de datos.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authError = verifyMigrationAuth(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = importBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Formato de lote de importación inválido.",
        },
        { status: 400 }
      );
    }

    const { mode, defaultPassword, profiles } = parsed.data;
    const summary = { created: 0, updated: 0, skipped: 0, errors: 0 };
    const results: Array<{
      username: string;
      displayName: string;
      status: "created" | "updated" | "skipped" | "error";
      email?: string;
      tempPassword?: string;
      linksImported: number;
      socialsImported: number;
      hasAvatar: boolean;
      hasBackground: boolean;
      hasQr: boolean;
      reason?: string;
    }> = [];

    for (const raw of profiles) {
      const cleanUsername = normalizeUsername(raw.username).slice(0, 30);
      const usernameCheck = isValidUsername(cleanUsername);
      if (!usernameCheck.valid) {
        summary.errors += 1;
        results.push({
          username: raw.username,
          displayName: raw.displayName || raw.username,
          status: "error",
          linksImported: 0,
          socialsImported: 0,
          hasAvatar: false,
          hasBackground: false,
          hasQr: false,
          reason: usernameCheck.reason || "Nombre de usuario inválido.",
        });
        continue;
      }

      const displayName = (raw.displayName.trim() || cleanUsername).slice(0, 60);
      const safeDisplayName =
        displayName.length >= 2 ? displayName : `${displayName}_`;
      const bio = raw.bio.trim().slice(0, 200);

      const avatarUrl =
        raw.avatarUrl && isValidAvatarUrl(raw.avatarUrl)
          ? raw.avatarUrl.trim()
          : "";
      const backgroundImageUrl =
        raw.backgroundImageUrl && isValidMediaImageUrl(raw.backgroundImageUrl)
          ? raw.backgroundImageUrl.trim()
          : "";
      const qrImageUrl =
        raw.qrImageUrl && isValidMediaImageUrl(raw.qrImageUrl)
          ? raw.qrImageUrl.trim()
          : "";
      const avatarColor = pickAvatarColor(cleanUsername, raw.avatarColor);
      const themeId: ThemeId = ALLOWED_THEMES.has(raw.themeId as ThemeId)
        ? (raw.themeId as ThemeId)
        : "minimal";
      const buttonStyle: ButtonStyle = ALLOWED_BUTTON_STYLES.has(
        raw.buttonStyle as ButtonStyle
      )
        ? (raw.buttonStyle as ButtonStyle)
        : "rounded";

      // Validar y deduplicar redes sociales
      const seenSocials = new Set<string>();
      const socials: SocialLink[] = [];
      for (const s of raw.socials) {
        const platform = s.platform.trim().toLowerCase() as SocialPlatform;
        if (!ALLOWED_SOCIALS.has(platform)) continue;
        if (!isValidSafeUrl(s.url)) continue;
        const normalized = normalizeUrl(s.url).slice(0, 300);
        const key = `${platform}|${normalized.toLowerCase()}`;
        if (seenSocials.has(key)) continue;
        seenSocials.add(key);
        socials.push({ platform, url: normalized });
        if (socials.length >= 12) break;
      }

      // Validar y deduplicar enlaces principales
      const seenLinks = new Set<string>();
      const links = [];
      for (const item of raw.links) {
        if (!isValidSafeUrl(item.url)) continue;
        const normalized = normalizeUrl(item.url).slice(0, 500);
        const key = normalized.toLowerCase();
        if (seenLinks.has(key)) continue;
        seenLinks.add(key);

        let fallbackTitle = normalized;
        try {
          fallbackTitle = new URL(normalized).hostname.replace(/^www\./, "");
        } catch {
          fallbackTitle = normalized;
        }

        const title = (item.title.trim() || fallbackTitle).slice(0, 80);
        const subtitle = item.subtitle.trim().slice(0, 120);
        const icon = (item.icon.trim() || "🔗").slice(0, 8);

        links.push({
          title,
          url: normalized,
          subtitle,
          icon,
          featured: Boolean(item.featured),
          active: item.active ?? true,
        });
      }

      // Correo único del usuario migrado
      const rawEmail = raw.email.trim().toLowerCase();
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail);
      const email = emailValid
        ? rawEmail
        : `${cleanUsername}@migrated.linnk.pro`;

      const plainPassword =
        raw.password && raw.password.length >= 6
          ? raw.password
          : defaultPassword && defaultPassword.length >= 6
            ? defaultPassword
            : generateTempPassword();

      try {
        const outcome = await db.importUserProfile({
          email,
          passwordHash: hashPassword(plainPassword),
          username: cleanUsername,
          displayName: safeDisplayName,
          bio,
          avatarUrl,
          avatarColor,
          backgroundImageUrl,
          qrImageUrl,
          themeId,
          buttonStyle,
          socials,
          links,
          mode,
        });

        summary[outcome.status] += 1;
        results.push({
          username: outcome.user.username,
          displayName: outcome.user.displayName,
          status: outcome.status,
          email: outcome.user.email,
          tempPassword:
            outcome.status === "created" ? plainPassword : undefined,
          linksImported: outcome.linksCount,
          socialsImported: socials.length,
          hasAvatar: Boolean(outcome.user.avatarUrl),
          hasBackground: Boolean(outcome.user.backgroundImageUrl),
          hasQr: Boolean(outcome.user.qrImageUrl),
        });
      } catch (err) {
        console.error(`[import POST] Failed for ${cleanUsername}:`, err);
        summary.errors += 1;
        results.push({
          username: cleanUsername,
          displayName: safeDisplayName,
          status: "error",
          linksImported: 0,
          socialsImported: 0,
          hasAvatar: Boolean(avatarUrl),
          hasBackground: Boolean(backgroundImageUrl),
          hasQr: Boolean(qrImageUrl),
          reason:
            err instanceof Error
              ? err.message
              : "Error interno al guardar el perfil.",
        });
      }
    }

    return NextResponse.json({
      ok: true,
      storage: getActiveStorageMode(),
      summary,
      results,
    });
  } catch (err) {
    console.error("[import POST] Unexpected error:", err);
    return NextResponse.json(
      { error: "No pudimos procesar el lote de importación." },
      { status: 500 }
    );
  }
}
