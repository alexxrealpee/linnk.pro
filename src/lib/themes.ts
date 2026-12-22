import type { ButtonStyle, SocialPlatform, ThemeId } from "@/types";

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  description: string;
  previewBg: string;
  previewCard: string;
  previewDot: string;
  pageBg: string;
  textPrimary: string;
  textSecondary: string;
  cardBg: string;
  cardHover: string;
  cardBorder: string;
  cardText: string;
  cardSubtext: string;
  featuredBg: string;
  featuredText: string;
  socialBg: string;
  socialText: string;
  badgeBg: string;
  badgeText: string;
  footerText: string;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  minimal: {
    id: "minimal",
    name: "Blanco",
    description: "Limpio, luminoso y preciso",
    previewBg: "#ffffff",
    previewCard: "#f4f4f5",
    previewDot: "#09090b",
    pageBg: "bg-white",
    textPrimary: "text-zinc-950",
    textSecondary: "text-zinc-500",
    cardBg: "bg-white",
    cardHover: "hover:bg-zinc-50 hover:border-zinc-300",
    cardBorder: "border-zinc-200",
    cardText: "text-zinc-950",
    cardSubtext: "text-zinc-500",
    featuredBg: "bg-zinc-950 border border-zinc-950",
    featuredText: "text-white",
    socialBg: "bg-zinc-100 hover:bg-zinc-200",
    socialText: "text-zinc-700",
    badgeBg: "bg-zinc-100",
    badgeText: "text-zinc-600",
    footerText: "text-zinc-400",
  },
  obsidian: {
    id: "obsidian",
    name: "Negro",
    description: "Oscuro puro y minimalista",
    previewBg: "#09090b",
    previewCard: "#18181b",
    previewDot: "#ffffff",
    pageBg: "bg-zinc-950",
    textPrimary: "text-white",
    textSecondary: "text-zinc-400",
    cardBg: "bg-zinc-900",
    cardHover: "hover:bg-zinc-800/90 hover:border-zinc-700",
    cardBorder: "border-zinc-800",
    cardText: "text-zinc-100",
    cardSubtext: "text-zinc-400",
    featuredBg: "bg-white border border-white",
    featuredText: "text-zinc-950",
    socialBg: "bg-zinc-900 hover:bg-zinc-800 border border-zinc-800",
    socialText: "text-zinc-300",
    badgeBg: "bg-zinc-900 border border-zinc-800",
    badgeText: "text-zinc-300",
    footerText: "text-zinc-500",
  },
  paper: {
    id: "paper",
    name: "Editorial",
    description: "Marfil cálido con trazos definidos",
    previewBg: "#f7f5f0",
    previewCard: "#ffffff",
    previewDot: "#1c1917",
    pageBg: "bg-[#f7f5f0]",
    textPrimary: "text-stone-950",
    textSecondary: "text-stone-600",
    cardBg: "bg-white",
    cardHover: "hover:bg-stone-50",
    cardBorder: "border-stone-900",
    cardText: "text-stone-950",
    cardSubtext: "text-stone-500",
    featuredBg: "bg-stone-950 border border-stone-950",
    featuredText: "text-white",
    socialBg: "bg-stone-200/70 hover:bg-stone-200",
    socialText: "text-stone-900",
    badgeBg: "bg-stone-200/70",
    badgeText: "text-stone-700",
    footerText: "text-stone-500",
  },
  aurora: {
    id: "aurora",
    name: "Grafito",
    description: "Gris carbón neutro de alto contraste",
    previewBg: "#18181b",
    previewCard: "#27272a",
    previewDot: "#fafafa",
    pageBg: "bg-zinc-900",
    textPrimary: "text-zinc-50",
    textSecondary: "text-zinc-400",
    cardBg: "bg-zinc-800/80",
    cardHover: "hover:bg-zinc-800",
    cardBorder: "border-zinc-700/80",
    cardText: "text-zinc-100",
    cardSubtext: "text-zinc-400",
    featuredBg: "bg-zinc-100 border border-zinc-100",
    featuredText: "text-zinc-950",
    socialBg: "bg-zinc-800 hover:bg-zinc-700",
    socialText: "text-zinc-200",
    badgeBg: "bg-zinc-800",
    badgeText: "text-zinc-300",
    footerText: "text-zinc-500",
  },
  ocean: {
    id: "ocean",
    name: "Niebla",
    description: "Gris frío arquitectónico",
    previewBg: "#f4f4f5",
    previewCard: "#ffffff",
    previewDot: "#18181b",
    pageBg: "bg-zinc-100",
    textPrimary: "text-zinc-950",
    textSecondary: "text-zinc-600",
    cardBg: "bg-white",
    cardHover: "hover:bg-zinc-50",
    cardBorder: "border-zinc-200/90",
    cardText: "text-zinc-950",
    cardSubtext: "text-zinc-500",
    featuredBg: "bg-zinc-950 border border-zinc-950",
    featuredText: "text-white",
    socialBg: "bg-white hover:bg-zinc-200/70 border border-zinc-200",
    socialText: "text-zinc-700",
    badgeBg: "bg-white border border-zinc-200",
    badgeText: "text-zinc-600",
    footerText: "text-zinc-400",
  },
  sunset: {
    id: "sunset",
    name: "Arena",
    description: "Tono piedra natural y sobrio",
    previewBg: "#efece6",
    previewCard: "#faf9f6",
    previewDot: "#292524",
    pageBg: "bg-[#efece6]",
    textPrimary: "text-stone-900",
    textSecondary: "text-stone-600",
    cardBg: "bg-[#faf9f6]",
    cardHover: "hover:bg-white",
    cardBorder: "border-stone-300",
    cardText: "text-stone-900",
    cardSubtext: "text-stone-500",
    featuredBg: "bg-stone-900 border border-stone-900",
    featuredText: "text-stone-50",
    socialBg: "bg-stone-200/80 hover:bg-stone-300/70",
    socialText: "text-stone-800",
    badgeBg: "bg-stone-200/80",
    badgeText: "text-stone-700",
    footerText: "text-stone-500",
  },
  forest: {
    id: "forest",
    name: "Bosque",
    description: "Verde oscuro sólido y orgánico",
    previewBg: "#111a15",
    previewCard: "#18241e",
    previewDot: "#ecfdf5",
    pageBg: "bg-[#111a15]",
    textPrimary: "text-stone-100",
    textSecondary: "text-stone-400",
    cardBg: "bg-[#18241e]",
    cardHover: "hover:bg-[#1f2e26]",
    cardBorder: "border-[#26382e]",
    cardText: "text-stone-100",
    cardSubtext: "text-stone-400",
    featuredBg: "bg-stone-100 border border-stone-100",
    featuredText: "text-[#111a15]",
    socialBg: "bg-[#18241e] hover:bg-[#22332a] border border-[#26382e]",
    socialText: "text-stone-200",
    badgeBg: "bg-[#18241e] border border-[#26382e]",
    badgeText: "text-stone-300",
    footerText: "text-stone-500",
  },
  midnight: {
    id: "midnight",
    name: "Pizarra",
    description: "Azul pizarra profundo sin brillo",
    previewBg: "#0f172a",
    previewCard: "#1e293b",
    previewDot: "#f8fafc",
    pageBg: "bg-slate-950",
    textPrimary: "text-slate-50",
    textSecondary: "text-slate-400",
    cardBg: "bg-slate-900",
    cardHover: "hover:bg-slate-800/90",
    cardBorder: "border-slate-800",
    cardText: "text-slate-100",
    cardSubtext: "text-slate-400",
    featuredBg: "bg-white border border-white",
    featuredText: "text-slate-950",
    socialBg: "bg-slate-900 hover:bg-slate-800 border border-slate-800",
    socialText: "text-slate-300",
    badgeBg: "bg-slate-900 border border-slate-800",
    badgeText: "text-slate-300",
    footerText: "text-slate-500",
  },
};

export const THEME_LIST: ThemeConfig[] = Object.values(THEMES);

/**
 * Colores sólidos minimalistas para el avatar cuando no hay foto.
 * Se mantiene el export `AVATAR_GRADIENTS` como alias para compatibilidad.
 */
export const AVATAR_GRADIENTS = [
  { id: "obsidian", label: "Negro", className: "bg-zinc-950", hex: "#09090b" },
  { id: "graphite", label: "Grafito", className: "bg-zinc-700", hex: "#3f3f46" },
  { id: "stone", label: "Piedra", className: "bg-stone-700", hex: "#44403c" },
  { id: "slate", label: "Pizarra", className: "bg-slate-800", hex: "#1e293b" },
  { id: "forest", label: "Oliva", className: "bg-[#1f2e26]", hex: "#1f2e26" },
  { id: "sand", label: "Arena", className: "bg-stone-300 text-stone-900", hex: "#d6d3d1" },
];

const LEGACY_AVATAR_COLOR_MAP: Record<string, string> = {
  "from-violet-500 to-fuchsia-500": "bg-zinc-950",
  "from-sky-500 to-indigo-600": "bg-slate-800",
  "from-orange-500 to-rose-500": "bg-stone-700",
  "from-emerald-500 to-teal-600": "bg-[#1f2e26]",
  "from-amber-400 to-orange-600": "bg-stone-700",
  "from-slate-700 to-slate-950": "bg-zinc-700",
};

export const ALLOWED_AVATAR_COLOR_VALUES = new Set<string>([
  ...AVATAR_GRADIENTS.map((g) => g.className),
  ...Object.keys(LEGACY_AVATAR_COLOR_MAP),
]);

export function resolveAvatarColorClass(stored?: string): string {
  if (!stored) return "bg-zinc-950";
  if (LEGACY_AVATAR_COLOR_MAP[stored]) {
    return LEGACY_AVATAR_COLOR_MAP[stored];
  }
  if (stored.startsWith("from-")) {
    return "bg-zinc-950";
  }
  return stored;
}

export const BUTTON_STYLES: { id: ButtonStyle; label: string }[] = [
  { id: "rounded", label: "Redondeado" },
  { id: "pill", label: "Píldora" },
  { id: "sharp", label: "Recto" },
  { id: "outline", label: "Contorno" },
  { id: "shadow", label: "Borde firme" },
];

export const SOCIAL_PLATFORMS: {
  id: SocialPlatform;
  label: string;
  placeholder: string;
}[] = [
  { id: "instagram", label: "Instagram", placeholder: "https://instagram.com/tuusuario" },
  { id: "twitter", label: "X / Twitter", placeholder: "https://x.com/tuusuario" },
  { id: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@tuusuario" },
  { id: "youtube", label: "YouTube", placeholder: "https://youtube.com/@tucanal" },
  { id: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/in/tuperfil" },
  { id: "github", label: "GitHub", placeholder: "https://github.com/tuusuario" },
  { id: "whatsapp", label: "WhatsApp", placeholder: "https://wa.me/573001234567" },
  { id: "email", label: "Email", placeholder: "mailto:hola@tudominio.com" },
  { id: "website", label: "Sitio Web", placeholder: "https://tusitioweb.com" },
];

export const LINK_EMOJI_PRESETS = [
  "↗",
  "🔗",
  "💼",
  "🎥",
  "🎙️",
  "🛍️",
  "📅",
  "📚",
  "💌",
  "🎵",
  "📍",
  "💬",
];

export function getButtonClasses(
  buttonStyle: ButtonStyle,
  theme: ThemeConfig,
  featured: boolean
): string {
  const radius =
    buttonStyle === "pill"
      ? "rounded-full"
      : buttonStyle === "sharp"
        ? "rounded-none"
        : "rounded-xl";

  if (featured) {
    return `${radius} ${theme.featuredBg} ${theme.featuredText} hover:opacity-90`;
  }

  if (buttonStyle === "outline") {
    return `${radius} bg-transparent border ${theme.cardBorder} ${theme.textPrimary} hover:opacity-80`;
  }

  if (buttonStyle === "shadow") {
    return `${radius} border-2 ${theme.cardBorder} ${theme.cardBg} ${theme.cardText} hover:opacity-95`;
  }

  return `${radius} border ${theme.cardBorder} ${theme.cardBg} ${theme.cardText} ${theme.cardHover}`;
}
