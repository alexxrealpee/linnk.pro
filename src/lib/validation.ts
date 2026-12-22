import { z } from "zod";
import { ALLOWED_AVATAR_COLOR_VALUES } from "@/lib/themes";

const SAFE_DATA_IMAGE_REGEX =
  /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export const RESERVED_USERNAMES = new Set([
  "api",
  "login",
  "register",
  "signup",
  "signin",
  "logout",
  "dashboard",
  "admin",
  "chat",
  "settings",
  "profile",
  "account",
  "pricing",
  "about",
  "terms",
  "privacy",
  "help",
  "support",
  "blog",
  "docs",
  "app",
  "www",
  "linnk",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export function normalizeUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
}

export function isValidUsername(username: string): {
  valid: boolean;
  reason?: string;
} {
  const clean = username.trim().toLowerCase();
  if (clean.length < 3) {
    return { valid: false, reason: "Debe tener al menos 3 caracteres." };
  }
  if (clean.length > 30) {
    return { valid: false, reason: "Máximo 30 caracteres." };
  }
  if (!/^[a-z0-9][a-z0-9._-]*[a-z0-9]$/.test(clean)) {
    return {
      valid: false,
      reason:
        "Solo letras minúsculas, números, puntos, guiones y guiones bajos (sin empezar ni terminar con símbolo).",
    };
  }
  if (RESERVED_USERNAMES.has(clean)) {
    return { valid: false, reason: "Este nombre está reservado por la plataforma." };
  }
  return { valid: true };
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const schemeMatch = trimmed.match(/^([a-z][a-z0-9+.-]*):/i);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme === "http" || scheme === "https") {
      return trimmed.replace(/^https?:/i, `${scheme}:`);
    }
    if (scheme === "mailto" || scheme === "tel") {
      return trimmed.replace(/^(mailto|tel):/i, `${scheme}:`);
    }
    return "";
  }

  return `https://${trimmed}`;
}

export function isValidSafeUrl(raw: string): boolean {
  const normalized = normalizeUrl(raw);
  if (!normalized) return false;

  if (normalized.startsWith("mailto:")) {
    const emailPart = normalized.slice("mailto:".length).split("?")[0];
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailPart);
  }

  if (normalized.startsWith("tel:")) {
    const phonePart = normalized.slice("tel:".length);
    return /^[0-9+\-().\s]{5,25}$/.test(phonePart);
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    if (!parsed.hostname || /\s/.test(normalized)) {
      return false;
    }
    return parsed.hostname === "localhost" || parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

export function isValidAvatarUrl(raw: string, maxDataLength = 500000): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (SAFE_DATA_IMAGE_REGEX.test(trimmed)) {
    return trimmed.length <= maxDataLength;
  }
  if (trimmed.length > 2000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isValidMediaImageUrl(raw: string): boolean {
  return isValidAvatarUrl(raw, 1500000);
}

const safeLinkUrlSchema = z
  .string()
  .trim()
  .min(3, "Ingresa una URL válida.")
  .max(500, "La URL es demasiado larga.")
  .refine(isValidSafeUrl, {
    message: "Ingresa una URL válida (http, https, mailto o tel).",
  });

export const registerSchema = z.object({
  email: z.string().trim().email("Ingresa un correo electrónico válido."),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres.")
    .max(100),
  username: z.string().trim().min(3).max(30),
  displayName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre o marca (mínimo 2 caracteres).")
    .max(60),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo electrónico válido."),
  password: z.string().min(1, "Ingresa tu contraseña."),
});

export const createLinkSchema = z.object({
  title: z.string().trim().min(1, "El título es obligatorio.").max(80),
  url: safeLinkUrlSchema,
  subtitle: z.string().trim().max(120).optional().default(""),
  icon: z.string().trim().max(8).optional().default("🔗"),
  featured: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});

export const updateLinkSchema = z.object({
  title: z.string().trim().min(1, "El título es obligatorio.").max(80).optional(),
  url: safeLinkUrlSchema.optional(),
  subtitle: z.string().trim().max(120).optional(),
  icon: z.string().trim().max(8).optional(),
  featured: z.boolean().optional(),
  active: z.boolean().optional(),
});

export const updateProfileSchema = z.object({
  username: z.string().trim().min(3).max(30).optional(),
  displayName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre o marca (mínimo 2 caracteres).")
    .max(60)
    .optional(),
  bio: z.string().trim().max(200).optional(),
  avatarUrl: z
    .string()
    .trim()
    .max(500000)
    .refine((val) => isValidAvatarUrl(val), {
      message: "La imagen de perfil debe ser una URL válida o JPG/PNG/WebP.",
    })
    .optional(),
  backgroundImageUrl: z
    .string()
    .trim()
    .max(1500000)
    .refine(isValidMediaImageUrl, {
      message: "La imagen de fondo debe ser una URL válida o JPG/PNG/WebP.",
    })
    .optional(),
  qrImageUrl: z
    .string()
    .trim()
    .max(1500000)
    .refine(isValidMediaImageUrl, {
      message: "La imagen QR debe ser una URL válida o JPG/PNG/WebP.",
    })
    .optional(),
  customHtml: z.string().max(250000, "El bloque HTML supera el límite permitido.").optional(),
  customHtmlPosition: z.enum(["top", "bottom", "full"]).optional(),
  profileLayout: z.enum(["minimal", "showcase"]).optional(),
  avatarColor: z
    .string()
    .trim()
    .refine((val) => ALLOWED_AVATAR_COLOR_VALUES.has(val), {
      message: "Color de avatar no permitido.",
    })
    .optional(),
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
    .optional(),
  buttonStyle: z
    .enum(["pill", "rounded", "sharp", "outline", "shadow"])
    .optional(),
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
        url: z
          .string()
          .trim()
          .max(300)
          .refine((val) => val === "" || isValidSafeUrl(val), {
            message: "Ingresa una URL válida para la red social.",
          }),
      })
    )
    .max(12)
    .optional(),
});
