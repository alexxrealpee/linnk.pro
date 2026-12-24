import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  clearGooglePendingCookie,
  getGooglePendingPayload,
  getSessionUserId,
  hashPassword,
  setSessionCookie,
} from "@/lib/auth";
import { db } from "@/lib/db";
import { ConflictError } from "@/lib/db/repository";
import { getDashboardProfileByUserId } from "@/lib/profile";
import {
  isValidAvatarUrl,
  isValidMediaImageUrl,
  isValidSafeUrl,
  isValidUsername,
  normalizeUrl,
  normalizeUsername,
  registerSchema,
} from "@/lib/validation";
import type {
  ButtonStyle,
  CustomHtmlPosition,
  SocialLink,
  SocialPlatform,
  ThemeId,
} from "@/types";

export const dynamic = "force-dynamic";

const publishDraftSchema = z.object({
  registration: registerSchema.pick({ email: true, password: true }).optional(),
  username: z.string().trim().min(3).max(30),
  displayName: z.string().trim().max(60).optional().default(""),
  bio: z.string().trim().max(200).optional().default(""),
  avatarUrl: z.string().trim().max(600000).optional().default(""),
  backgroundImageUrl: z.string().trim().max(1500000).optional().default(""),
  qrImageUrl: z.string().trim().max(1500000).optional().default(""),
  customHtml: z.string().max(250000).optional().default(""),
  customHtmlPosition: z
    .enum(["top", "bottom", "full"])
    .optional()
    .default("top"),
  themeId: z
    .enum([
      "minimal",
      "obsidian",
      "aurora",
      "sunset",
      "forest",
      "midnight",
      "paper",
      "ocean",
    ])
    .optional()
    .default("minimal"),
  buttonStyle: z
    .enum(["pill", "rounded", "sharp", "outline", "shadow"])
    .optional()
    .default("rounded"),
  socials: z
    .array(
      z.object({
        platform: z.enum([
          "instagram",
          "twitter",
          "tiktok",
          "youtube",
          "linkedin",
          "github",
          "whatsapp",
          "email",
          "website",
        ]),
        url: z.string().trim().max(300),
      })
    )
    .max(12)
    .optional()
    .default([]),
  links: z
    .array(
      z.object({
        title: z.string().trim().max(80).optional().default(""),
        url: z.string().trim().max(500),
        subtitle: z.string().trim().max(120).optional().default(""),
        icon: z.string().trim().max(8).optional().default("↗"),
        featured: z.boolean().optional().default(false),
      })
    )
    .max(50)
    .optional()
    .default([]),
});

export async function POST(request: Request) {
  const sessionUserId = await getSessionUserId();
  const existing = sessionUserId ? await db.findUserById(sessionUserId) : null;
  const googlePending = await getGooglePendingPayload();
  if (existing || (googlePending && await db.findUserByEmail(googlePending.email))) {
    return NextResponse.json(
      {
        existingProfile: true,
        error: "Ya tienes un perfil. Entra al panel para editarlo sin perder tus enlaces.",
      },
      { status: 409 }
    );
  }

  try {
    const body = await request.json();
    const parsed = publishDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Revisa los datos de tu perfil antes de publicar.",
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const cleanUsername = normalizeUsername(data.username);
    const usernameCheck = isValidUsername(cleanUsername);
    if (!usernameCheck.valid) {
      return NextResponse.json(
        { error: usernameCheck.reason, field: "username" },
        { status: 400 }
      );
    }

    const registration = data.registration;
    if (!googlePending && !registration) {
      return NextResponse.json({ requireAuth: true, error: "Inicia sesión para publicar." }, { status: 401 });
    }
    if (registration && (googlePending || await db.findUserByEmail(registration.email))) {
      return NextResponse.json({ error: "Inicia sesión con la cuenta existente para acceder al panel." }, { status: 409 });
    }
    const available = await db.isUsernameAvailable(cleanUsername);
    if (!available) {
      return NextResponse.json(
        {
          error: `linnk.pro/${cleanUsername} ya está ocupado. Escribe otro usuario en el chat para publicarlo.`,
          field: "username",
        },
        { status: 409 }
      );
    }

    const fallbackName = googlePending?.name || cleanUsername;
    const rawDisplayName = (data.displayName || fallbackName).trim().slice(0, 60);
    const displayName =
      rawDisplayName.length >= 2 ? rawDisplayName : `${rawDisplayName}_`;

    const avatarUrl =
      data.avatarUrl && isValidAvatarUrl(data.avatarUrl)
        ? data.avatarUrl
        : googlePending?.picture && isValidAvatarUrl(googlePending.picture)
          ? googlePending.picture
          : "";

    const backgroundImageUrl =
      data.backgroundImageUrl && isValidMediaImageUrl(data.backgroundImageUrl)
        ? data.backgroundImageUrl
        : "";

    const qrImageUrl =
      data.qrImageUrl && isValidMediaImageUrl(data.qrImageUrl)
        ? data.qrImageUrl
        : "";

    const socials: SocialLink[] = data.socials
      .filter((s) => isValidSafeUrl(s.url))
      .map((s) => ({
        platform: s.platform as SocialPlatform,
        url: normalizeUrl(s.url),
      }));

    const cleanLinks = data.links
      .filter((l) => isValidSafeUrl(l.url))
      .map((l, index) => {
        const normalized = normalizeUrl(l.url);
        let fallbackTitle = normalized;
        try {
          fallbackTitle = new URL(normalized).hostname.replace(/^www\./, "");
        } catch {
          fallbackTitle = normalized;
        }
        return {
          title: (l.title || fallbackTitle).slice(0, 80),
          url: normalized,
          subtitle: (l.subtitle || "").slice(0, 120),
          icon: (l.icon || "↗").slice(0, 8),
          featured: index === 0 ? true : Boolean(l.featured),
          active: true,
        };
      });

    // El alta es atómica. Nunca aplicar un borrador sobre un perfil existente.
    const created = await db.importUserProfile({
      email: registration?.email.toLowerCase() ?? googlePending!.email,
      passwordHash: hashPassword(registration?.password ?? crypto.randomBytes(18).toString("base64url")),
      username: cleanUsername,
      displayName,
      bio: data.bio,
      avatarUrl,
      avatarColor: "bg-zinc-950",
      backgroundImageUrl,
      qrImageUrl,
      customHtml: data.customHtml,
      customHtmlPosition: data.customHtmlPosition as CustomHtmlPosition,
      profileLayout: "minimal",
      themeId: data.themeId as ThemeId,
      buttonStyle: data.buttonStyle as ButtonStyle,
      socials,
      links: cleanLinks,
      mode: "create",
    });
    const finalUserId = created.user.id;
    await clearGooglePendingCookie();
    await setSessionCookie(finalUserId);

    const dashboardProfile = await getDashboardProfileByUserId(finalUserId);
    return NextResponse.json({
      ok: true,
      profile: dashboardProfile,
    });
  } catch (err) {
    if (err instanceof ConflictError) {
      return NextResponse.json(
        { error: err.message, field: "username" },
        { status: 409 }
      );
    }
    console.error("[onboarding publish] Error:", err);
    return NextResponse.json(
      { error: "No pudimos publicar tu página. Intenta nuevamente." },
      { status: 500 }
    );
  }
}
