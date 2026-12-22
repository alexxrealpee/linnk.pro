import type { ButtonStyle, SocialPlatform, ThemeId } from "@/types";

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  description: string;
  previewBg: string;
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
    name: "Minimalista",
    description: "Limpio, luminoso y profesional",
    previewBg: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
    pageBg: "bg-gradient-to-b from-slate-50 via-white to-slate-100",
    textPrimary: "text-slate-900",
    textSecondary: "text-slate-600",
    cardBg: "bg-white",
    cardHover: "hover:bg-slate-50 hover:-translate-y-0.5",
    cardBorder: "border-slate-200/90",
    cardText: "text-slate-900",
    cardSubtext: "text-slate-500",
    featuredBg: "bg-slate-900",
    featuredText: "text-white",
    socialBg: "bg-slate-100 hover:bg-slate-200",
    socialText: "text-slate-700",
    badgeBg: "bg-slate-900/5",
    badgeText: "text-slate-700",
    footerText: "text-slate-400",
  },
  obsidian: {
    id: "obsidian",
    name: "Obsidiana",
    description: "Modo oscuro elegante y sobrio",
    previewBg: "linear-gradient(135deg, #09090b 0%, #27272a 100%)",
    pageBg: "bg-gradient-to-b from-zinc-950 via-zinc-900 to-black",
    textPrimary: "text-white",
    textSecondary: "text-zinc-400",
    cardBg: "bg-zinc-900/90",
    cardHover: "hover:bg-zinc-800/90 hover:-translate-y-0.5",
    cardBorder: "border-zinc-800",
    cardText: "text-zinc-100",
    cardSubtext: "text-zinc-400",
    featuredBg: "bg-white",
    featuredText: "text-zinc-950",
    socialBg: "bg-zinc-800/80 hover:bg-zinc-700",
    socialText: "text-zinc-200",
    badgeBg: "bg-white/10",
    badgeText: "text-zinc-200",
    footerText: "text-zinc-500",
  },
  aurora: {
    id: "aurora",
    name: "Aurora",
    description: "Gradiente violeta con cristal translúcido",
    previewBg: "linear-gradient(135deg, #312e81 0%, #7c3aed 50%, #db2777 100%)",
    pageBg: "bg-gradient-to-br from-indigo-950 via-violet-900 to-fuchsia-900",
    textPrimary: "text-white",
    textSecondary: "text-violet-200",
    cardBg: "bg-white/12 backdrop-blur-md",
    cardHover: "hover:bg-white/20 hover:-translate-y-0.5",
    cardBorder: "border-white/20",
    cardText: "text-white",
    cardSubtext: "text-violet-200/85",
    featuredBg: "bg-white",
    featuredText: "text-violet-950",
    socialBg: "bg-white/15 hover:bg-white/25",
    socialText: "text-white",
    badgeBg: "bg-white/15",
    badgeText: "text-white",
    footerText: "text-violet-200/70",
  },
  sunset: {
    id: "sunset",
    name: "Atardecer",
    description: "Tonos cálidos vibrantes y energía creativa",
    previewBg: "linear-gradient(135deg, #fb923c 0%, #f43f5e 60%, #9333ea 100%)",
    pageBg: "bg-gradient-to-br from-amber-500 via-rose-500 to-purple-700",
    textPrimary: "text-white",
    textSecondary: "text-rose-100",
    cardBg: "bg-white/95",
    cardHover: "hover:bg-white hover:-translate-y-0.5",
    cardBorder: "border-white/60",
    cardText: "text-slate-900",
    cardSubtext: "text-slate-500",
    featuredBg: "bg-slate-950",
    featuredText: "text-white",
    socialBg: "bg-white/20 hover:bg-white/30",
    socialText: "text-white",
    badgeBg: "bg-black/15",
    badgeText: "text-white",
    footerText: "text-rose-100/80",
  },
  forest: {
    id: "forest",
    name: "Esmeralda",
    description: "Verde profundo orgánico y moderno",
    previewBg: "linear-gradient(135deg, #022c22 0%, #065f46 55%, #10b981 100%)",
    pageBg: "bg-gradient-to-b from-emerald-950 via-teal-950 to-slate-950",
    textPrimary: "text-emerald-50",
    textSecondary: "text-emerald-200/80",
    cardBg: "bg-emerald-900/45 backdrop-blur-sm",
    cardHover: "hover:bg-emerald-800/55 hover:-translate-y-0.5",
    cardBorder: "border-emerald-500/30",
    cardText: "text-emerald-50",
    cardSubtext: "text-emerald-200/75",
    featuredBg: "bg-emerald-400",
    featuredText: "text-emerald-950",
    socialBg: "bg-emerald-800/50 hover:bg-emerald-700/60",
    socialText: "text-emerald-100",
    badgeBg: "bg-emerald-400/15",
    badgeText: "text-emerald-200",
    footerText: "text-emerald-300/60",
  },
  midnight: {
    id: "midnight",
    name: "Neón",
    description: "Azul nocturno con destellos cian",
    previewBg: "linear-gradient(135deg, #020617 0%, #0f172a 50%, #0284c7 100%)",
    pageBg: "bg-gradient-to-b from-slate-950 via-blue-950 to-slate-950",
    textPrimary: "text-white",
    textSecondary: "text-sky-200/80",
    cardBg: "bg-slate-900/80 backdrop-blur-md",
    cardHover: "hover:bg-slate-800/90 hover:border-cyan-400/70 hover:-translate-y-0.5",
    cardBorder: "border-cyan-500/35",
    cardText: "text-white",
    cardSubtext: "text-sky-200/70",
    featuredBg: "bg-gradient-to-r from-cyan-400 to-blue-500",
    featuredText: "text-slate-950",
    socialBg: "bg-cyan-500/15 hover:bg-cyan-500/25",
    socialText: "text-cyan-200",
    badgeBg: "bg-cyan-400/15",
    badgeText: "text-cyan-200",
    footerText: "text-sky-300/50",
  },
  paper: {
    id: "paper",
    name: "Editorial",
    description: "Crema cálido con bordes marcados",
    previewBg: "linear-gradient(135deg, #fefce8 0%, #fde68a 100%)",
    pageBg: "bg-[#faf6ef]",
    textPrimary: "text-stone-900",
    textSecondary: "text-stone-600",
    cardBg: "bg-[#fffdf9]",
    cardHover: "hover:-translate-y-0.5 hover:bg-amber-50/70",
    cardBorder: "border-stone-900 border-2",
    cardText: "text-stone-900",
    cardSubtext: "text-stone-600",
    featuredBg: "bg-amber-300 border-stone-900 border-2",
    featuredText: "text-stone-950",
    socialBg: "bg-stone-200/80 hover:bg-stone-300/80",
    socialText: "text-stone-900",
    badgeBg: "bg-stone-900/10",
    badgeText: "text-stone-800",
    footerText: "text-stone-500",
  },
  ocean: {
    id: "ocean",
    name: "Océano",
    description: "Fresco, azul brillante y ligero",
    previewBg: "linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)",
    pageBg: "bg-gradient-to-b from-sky-400 via-blue-600 to-indigo-700",
    textPrimary: "text-white",
    textSecondary: "text-sky-100",
    cardBg: "bg-white/92 backdrop-blur-sm",
    cardHover: "hover:bg-white hover:-translate-y-0.5",
    cardBorder: "border-white/50",
    cardText: "text-slate-900",
    cardSubtext: "text-slate-500",
    featuredBg: "bg-slate-950",
    featuredText: "text-white",
    socialBg: "bg-white/20 hover:bg-white/30",
    socialText: "text-white",
    badgeBg: "bg-white/20",
    badgeText: "text-white",
    footerText: "text-sky-100/75",
  },
};

export const THEME_LIST: ThemeConfig[] = Object.values(THEMES);

export const AVATAR_GRADIENTS = [
  { id: "violet", label: "Violeta", className: "from-violet-500 to-fuchsia-500" },
  { id: "ocean", label: "Océano", className: "from-sky-500 to-indigo-600" },
  { id: "sunset", label: "Coral", className: "from-orange-500 to-rose-500" },
  { id: "emerald", label: "Esmeralda", className: "from-emerald-500 to-teal-600" },
  { id: "amber", label: "Dorado", className: "from-amber-400 to-orange-600" },
  { id: "slate", label: "Grafito", className: "from-slate-700 to-slate-950" },
];

export const BUTTON_STYLES: { id: ButtonStyle; label: string }[] = [
  { id: "pill", label: "Píldora" },
  { id: "rounded", label: "Redondeado" },
  { id: "sharp", label: "Recto" },
  { id: "outline", label: "Contorno" },
  { id: "shadow", label: "Relieve" },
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
  "🔗",
  "🚀",
  "✨",
  "💼",
  "🎥",
  "🎙️",
  "🛍️",
  "📅",
  "📚",
  "💌",
  "🎵",
  "💡",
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
        : "rounded-2xl";

  if (featured) {
    const extraShadow =
      buttonStyle === "shadow" ? "shadow-[4px_4px_0px_rgba(0,0,0,0.45)]" : "shadow-lg";
    return `${radius} ${theme.featuredBg} ${theme.featuredText} ${extraShadow} hover:opacity-95 hover:-translate-y-0.5`;
  }

  if (buttonStyle === "outline") {
    return `${radius} bg-transparent border-2 ${theme.cardBorder} ${theme.textPrimary} hover:bg-white/10 hover:-translate-y-0.5`;
  }

  if (buttonStyle === "shadow") {
    return `${radius} border ${theme.cardBorder} ${theme.cardBg} ${theme.cardText} shadow-[4px_4px_0px_rgba(15,23,42,0.35)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_rgba(15,23,42,0.35)]`;
  }

  return `${radius} border ${theme.cardBorder} ${theme.cardBg} ${theme.cardText} ${theme.cardHover} shadow-sm`;
}
