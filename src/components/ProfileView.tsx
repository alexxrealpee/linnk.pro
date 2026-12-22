"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  Download,
  Github,
  Globe,
  Heart,
  Instagram,
  Link2,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Music2,
  Phone,
  QrCode,
  Search,
  Share2,
  Star,
  Twitter,
  User,
  UserPlus,
  Users,
  X,
  Youtube,
} from "lucide-react";
import { BrandMark } from "@/components/BrandLogo";
import { CustomHtmlBlock } from "@/components/CustomHtmlBlock";
import { SocialIcon } from "@/components/SocialIcon";
import {
  getButtonClasses,
  resolveAvatarColorClass,
  THEMES,
} from "@/lib/themes";
import type { PublicProfile } from "@/types";

interface ProfileViewProps {
  profile: PublicProfile;
  mode?: "public" | "preview";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Icono lineal blanco limpio para los botones tipo cristal del diseño de referencia.
 */
function ShowcaseLinkIcon({
  url,
  title,
  size = 18,
}: {
  url: string;
  title: string;
  size?: number;
}) {
  const h = `${url} ${title}`.toLowerCase();

  if (h.includes("instagram")) {
    return <Instagram size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (h.includes("facebook") || h.includes("fb.com")) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    );
  }
  if (h.includes("youtube") || h.includes("youtu.be")) {
    return <Youtube size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (h.includes("tiktok")) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
      </svg>
    );
  }
  if (h.includes("wa.me") || h.includes("whatsapp")) {
    return <MessageCircle size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (h.includes("linkedin")) {
    return <Linkedin size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (h.includes("github")) {
    return <Github size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (h.includes("twitter") || h.includes("x.com")) {
    return <Twitter size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (h.includes("spotify") || h.includes("music")) {
    return <Music2 size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (url.toLowerCase().startsWith("mailto:") || h.includes("correo")) {
    return <Mail size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (url.toLowerCase().startsWith("tel:") || h.includes("llamar")) {
    return <Phone size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (h.includes("maps") || h.includes("ubicaci")) {
    return <MapPin size={size} strokeWidth={1.9} className="shrink-0" />;
  }
  if (h.includes("web") || h.includes("sitio")) {
    return <Globe size={size} strokeWidth={1.9} className="shrink-0" />;
  }

  return (
    <Link2
      size={size}
      strokeWidth={1.9}
      className="shrink-0 -rotate-45"
    />
  );
}

export function ProfileView({ profile, mode = "public" }: ProfileViewProps) {
  const [copied, setCopied] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [fallbackQrUrl, setFallbackQrUrl] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [liked, setLiked] = useState(false);
  const [followed, setFollowed] = useState(false);
  const [rating, setRating] = useState(0);

  const theme = THEMES[profile.themeId] ?? THEMES.minimal;
  const activeLinks = profile.links.filter((l) => l.active);
  const isPreview = mode === "preview";
  const isShowcase = profile.profileLayout === "showcase";
  const hasCustomBg = Boolean(profile.backgroundImageUrl);
  const hasCustomHtml = Boolean(profile.customHtml?.trim());
  const htmlPosition = profile.customHtmlPosition || "top";
  const isFullCustomHtml = hasCustomHtml && htmlPosition === "full";

  const effectiveQrUrl = profile.qrImageUrl || fallbackQrUrl;

  // Generar QR de respaldo si el perfil usa diseño showcase y no tiene imagen QR propia
  useEffect(() => {
    if (profile.qrImageUrl || !isShowcase) return;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://linnk.pro";
    QRCode.toDataURL(`${origin}/${profile.username}`, {
      width: 360,
      margin: 1,
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then(setFallbackQrUrl)
      .catch(() => {});
  }, [profile.qrImageUrl, profile.username, isShowcase]);

  // Restaurar estado local de interacción del visitante (like / follow / estrellas)
  useEffect(() => {
    if (isPreview || !isShowcase) return;
    try {
      const raw = window.localStorage.getItem(
        `linnk_interact_${profile.username}`
      );
      if (raw) {
        const parsed = JSON.parse(raw) as {
          liked?: boolean;
          followed?: boolean;
          rating?: number;
        };
        setLiked(Boolean(parsed.liked));
        setFollowed(Boolean(parsed.followed));
        setRating(Number(parsed.rating) || 0);
      }
    } catch {
      // Ignorar
    }
  }, [profile.username, isPreview, isShowcase]);

  function saveInteraction(next: {
    liked?: boolean;
    followed?: boolean;
    rating?: number;
  }) {
    if (isPreview) return;
    const merged = {
      liked: next.liked ?? liked,
      followed: next.followed ?? followed,
      rating: next.rating ?? rating,
    };
    setLiked(merged.liked);
    setFollowed(merged.followed);
    setRating(merged.rating);
    try {
      window.localStorage.setItem(
        `linnk_interact_${profile.username}`,
        JSON.stringify(merged)
      );
    } catch {
      // Ignorar
    }
  }

  function handleLinkClick(linkId: string) {
    if (isPreview) return;
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(`/api/links/${linkId}/click`);
      } else {
        fetch(`/api/links/${linkId}/click`, {
          method: "POST",
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // No bloquear la navegación si falla el tracking
    }
  }

  async function handleShare() {
    if (isPreview) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profile.displayName} | Linnk.Pro`,
          text: profile.bio || `Mira los enlaces de ${profile.displayName}`,
          url,
        });
        return;
      } catch {
        // Fallback a copiar enlace
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignorar
    }
  }

  function handleSaveContactVcf() {
    if (isPreview) return;
    const origin = window.location.origin;
    const profileUrl = `${origin}/${profile.username}`;
    const safeName = (profile.displayName || profile.username).replace(
      /[\r\n]+/g,
      " "
    );
    const safeBio = (profile.bio || "").replace(/[\r\n]+/g, " ");
    const vcard = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${safeName}`,
      `URL:${profileUrl}`,
      safeBio ? `NOTE:${safeBio}` : "",
      "END:VCARD",
    ]
      .filter(Boolean)
      .join("\n");

    const blob = new Blob([vcard], { type: "text/vcard;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${profile.username}.vcf`;
    a.click();
    saveInteraction({ followed: true });
  }

  function handleDownloadQr() {
    if (!effectiveQrUrl) return;
    const a = document.createElement("a");
    a.href = effectiveQrUrl;
    a.download = `linnk-pro-${profile.username}-qr.png`;
    a.click();
  }

  const qrModal = !isPreview && qrModalOpen && effectiveQrUrl && (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={() => setQrModalOpen(false)}
    >
      <div
        className="w-full max-w-xs rounded-3xl bg-white p-6 text-center text-zinc-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-bold text-zinc-900">Código QR</span>
          <button
            type="button"
            onClick={() => setQrModalOpen(false)}
            className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
            aria-label="Cerrar"
          >
            <X size={16} />
          </button>
        </div>
        <div className="mx-auto flex items-center justify-center rounded-2xl border border-zinc-200 bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={effectiveQrUrl}
            alt={`Código QR de ${profile.displayName}`}
            className="h-56 w-56 object-contain"
          />
        </div>
        <p className="mt-3 text-xs font-medium text-zinc-500">
          linnk.pro/{profile.username}
        </p>
        <button
          type="button"
          onClick={handleDownloadQr}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 cursor-pointer"
        >
          <Download size={14} />
          Descargar QR
        </button>
      </div>
    </div>
  );

  // =========================================================================
  // DISEÑO DE REFERENCIA ("showcase") — Perfiles migrados estilo cristal + QR rombo
  // =========================================================================
  if (isShowcase) {
    const filteredLinks = searchQuery.trim()
      ? activeLinks.filter((l) =>
          `${l.title} ${l.subtitle}`
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase())
        )
      : activeLinks;

    const topBtnSize = isPreview ? "h-8 w-8" : "h-10 w-10";
    const topIconSize = isPreview ? 15 : 18;

    return (
      <div
        className={`relative flex flex-col items-center overflow-hidden bg-zinc-900 text-white ${
          isPreview
            ? "min-h-full px-3.5 pt-5 pb-0"
            : "min-h-screen px-4 pt-7 pb-0 sm:pt-10"
        }`}
        style={
          hasCustomBg
            ? {
                backgroundImage: `url("${profile.backgroundImageUrl}")`,
                backgroundSize: "cover",
                backgroundPosition: "center top",
                backgroundAttachment: isPreview ? "scroll" : "fixed",
              }
            : undefined
        }
      >
        {/* Velo sutil para mantener la foto nítida y el texto blanco legible */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            hasCustomBg ? "bg-black/22" : "bg-zinc-900"
          }`}
        />

        <div
          className={`relative z-10 flex w-full flex-1 flex-col items-center ${
            isPreview ? "max-w-[310px]" : "max-w-[430px]"
          }`}
        >
          {/* Cabecera: [QR] [Usuario] --- (Avatar con borde blanco) --- [Buscar] [Compartir] */}
          <div className="flex w-full items-start justify-between">
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => !isPreview && setQrModalOpen(true)}
                className={`${topBtnSize} inline-flex items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/50 cursor-pointer`}
                aria-label="Ver código QR"
              >
                <QrCode size={topIconSize} strokeWidth={1.9} />
              </button>

              {isPreview ? (
                <span
                  className={`${topBtnSize} inline-flex items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md`}
                >
                  <User size={topIconSize} strokeWidth={1.9} />
                </span>
              ) : (
                <Link
                  href="/login"
                  className={`${topBtnSize} inline-flex items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/50`}
                  aria-label="Acceder a cuenta"
                >
                  <User size={topIconSize} strokeWidth={1.9} />
                </Link>
              )}
            </div>

            {/* Foto de perfil circular con anillo blanco sólido */}
            <div
              className={`${
                isPreview ? "h-20 w-20 text-xl" : "h-26 w-26 text-2xl sm:h-28 sm:w-28"
              } relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-white bg-zinc-900 font-bold text-white shadow-xl`}
            >
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{getInitials(profile.displayName)}</span>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => !isPreview && setSearchOpen((v) => !v)}
                className={`${topBtnSize} inline-flex items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/50 cursor-pointer`}
                aria-label="Buscar enlaces"
              >
                <Search size={topIconSize} strokeWidth={1.9} />
              </button>

              <button
                type="button"
                onClick={handleShare}
                className={`${topBtnSize} inline-flex items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/50 cursor-pointer`}
                aria-label="Compartir perfil"
              >
                {copied ? (
                  <Check size={topIconSize} strokeWidth={2.1} />
                ) : (
                  <Share2 size={topIconSize} strokeWidth={1.9} />
                )}
              </button>
            </div>
          </div>

          {/* Nombre, @handle y bienvenida/biografía */}
          <div className="mt-3 text-center">
            <h1
              className={`font-bold tracking-tight text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)] ${
                isPreview ? "text-lg" : "text-2xl sm:text-[26px]"
              }`}
            >
              {profile.displayName || profile.username}
            </h1>

            <p
              className={`mt-0.5 font-normal text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] ${
                isPreview ? "text-xs" : "text-[15px]"
              }`}
            >
              @{profile.username}
            </p>

            <p
              className={`mx-auto mt-2 max-w-xs whitespace-pre-line leading-snug text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] ${
                isPreview ? "text-[11px]" : "text-[13.5px]"
              }`}
            >
              {profile.bio || "¡Bienvenido a mi perfil!"}
            </p>
          </div>

          {/* Fila de interacciones: ♡ 0  |  Guardar contacto  |  Seguidores 0 */}
          <div
            className={`mt-3.5 flex items-center justify-center gap-5 font-medium text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] ${
              isPreview ? "text-xs" : "text-sm"
            }`}
          >
            <button
              type="button"
              onClick={() => saveInteraction({ liked: !liked })}
              className="inline-flex items-center gap-1.5 transition hover:opacity-85 cursor-pointer"
              aria-label="Me gusta"
            >
              <Heart
                size={isPreview ? 15 : 18}
                strokeWidth={1.9}
                className={liked ? "fill-white text-white" : ""}
              />
              <span>{liked ? 1 : 0}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveContactVcf}
              className="inline-flex items-center transition hover:opacity-85 cursor-pointer"
              title="Guardar contacto"
              aria-label="Guardar contacto"
            >
              <UserPlus size={isPreview ? 15 : 18} strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => saveInteraction({ followed: !followed })}
              className="inline-flex items-center gap-1.5 transition hover:opacity-85 cursor-pointer"
              aria-label="Seguir"
            >
              <Users size={isPreview ? 15 : 18} strokeWidth={1.9} />
              <span>{followed ? 1 : 0}</span>
            </button>
          </div>

          {/* Fila de 5 estrellas */}
          <div className="mt-2.5 flex items-center justify-center gap-2 text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() =>
                  saveInteraction({ rating: rating === star ? 0 : star })
                }
                className="transition hover:scale-110 cursor-pointer"
                aria-label={`Calificar ${star} estrellas`}
              >
                <Star
                  size={isPreview ? 15 : 18}
                  strokeWidth={1.7}
                  className={star <= rating ? "fill-white text-white" : ""}
                />
              </button>
            ))}
          </div>

          {/* Buscador desplegable (al pulsar la lupa) */}
          {!isPreview && searchOpen && (
            <div className="mt-4 w-full">
              <div className="flex items-center gap-2 rounded-full border border-white/75 bg-black/35 px-4 py-2 backdrop-blur-md">
                <Search size={15} className="text-white/80" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar en este perfil..."
                  className="w-full bg-transparent text-xs text-white outline-none placeholder:text-white/65"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-white/75 hover:text-white cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Bloque HTML arriba (si aplica) */}
          {hasCustomHtml && htmlPosition === "top" && (
            <div className="mt-5 w-full">
              <CustomHtmlBlock html={profile.customHtml} mode={mode} />
            </div>
          )}

          {/* Lista de enlaces tipo Píldora en Cristal Esmerilado con borde blanco */}
          {isFullCustomHtml ? (
            <div className="mt-5 w-full flex-1">
              <CustomHtmlBlock
                html={profile.customHtml}
                mode={mode}
                fullPage
              />
            </div>
          ) : (
            <div
              className={`mt-6 flex w-full flex-col ${
                isPreview ? "gap-2.5" : "gap-3.5"
              }`}
            >
              {filteredLinks.map((link) => (
                <a
                  key={link.id}
                  href={isPreview ? undefined : link.url}
                  target={isPreview ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (isPreview) {
                      e.preventDefault();
                    } else {
                      handleLinkClick(link.id);
                    }
                  }}
                  className={`flex w-full items-center justify-center gap-2.5 rounded-full border-[1.5px] border-white/90 bg-white/18 text-center font-semibold text-white shadow-sm backdrop-blur-md transition hover:bg-white/28 active:scale-[0.99] ${
                    isPreview
                      ? "min-h-[42px] px-4 py-2.5 text-xs"
                      : "min-h-[54px] px-6 py-3.5 text-[15.5px]"
                  }`}
                >
                  <ShowcaseLinkIcon
                    url={link.url}
                    title={link.title}
                    size={isPreview ? 15 : 18}
                  />
                  <span className="truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
                    {link.title}
                  </span>
                </a>
              ))}
            </div>
          )}

          {/* Iconos de redes sociales adicionales (si tiene redes separadas) */}
          {profile.socials.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {profile.socials.map((social, index) => (
                <a
                  key={`${social.platform}-${index}`}
                  href={isPreview ? undefined : social.url}
                  target={isPreview ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (isPreview) e.preventDefault();
                  }}
                  title={social.platform}
                  className={`${
                    isPreview ? "h-8 w-8" : "h-10 w-10"
                  } inline-flex items-center justify-center rounded-full border border-white/60 bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25`}
                >
                  <SocialIcon
                    platform={social.platform}
                    size={isPreview ? 14 : 17}
                  />
                </a>
              ))}
            </div>
          )}

          {/* Bloque HTML abajo (si aplica) */}
          {hasCustomHtml && htmlPosition === "bottom" && (
            <div className="mt-5 w-full">
              <CustomHtmlBlock html={profile.customHtml} mode={mode} />
            </div>
          )}

          {/* Pie característico: QR rotado 45° en rombo + cápsula negra "Crear mi Linnk.Pro" */}
          <div className="relative mt-auto flex w-full flex-col items-center justify-end pt-14">
            {effectiveQrUrl && (
              <button
                type="button"
                onClick={() => !isPreview && setQrModalOpen(true)}
                aria-label="Ampliar código QR"
                className={`${
                  isPreview ? "h-28 w-28 p-2" : "h-38 w-38 p-3"
                } translate-y-8 rotate-45 overflow-hidden rounded-2xl bg-white shadow-2xl transition ${
                  isPreview
                    ? "cursor-default"
                    : "hover:scale-[1.03] cursor-pointer"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={effectiveQrUrl}
                  alt={`Código QR de ${profile.displayName}`}
                  className="h-full w-full object-contain"
                />
              </button>
            )}

            <div className="relative z-20 mb-5 -mt-3">
              {isPreview ? (
                <span className="inline-flex items-center justify-center rounded-full bg-black px-5 py-2 text-[11px] font-semibold text-white shadow-xl">
                  Crear mi Linnk.Pro
                </span>
              ) : (
                <Link
                  href="/"
                  className="inline-flex items-center justify-center rounded-full bg-black px-6 py-2.5 text-[13px] font-semibold text-white shadow-xl transition hover:bg-zinc-900"
                >
                  Crear mi Linnk.Pro
                </Link>
              )}
            </div>
          </div>
        </div>

        {qrModal}
      </div>
    );
  }

  // =========================================================================
  // DISEÑO MINIMALISTA ("minimal") — Perfiles nuevos B&N / Temas editoriales
  // =========================================================================
  const headerTextPrimary = hasCustomBg
    ? "text-white drop-shadow-sm"
    : theme.textPrimary;
  const headerTextSecondary = hasCustomBg
    ? "text-white/85 drop-shadow-xs"
    : theme.textSecondary;
  const headerBadgeBg = hasCustomBg
    ? "bg-black/35 backdrop-blur-md"
    : theme.badgeBg;
  const headerBadgeText = hasCustomBg ? "text-white" : theme.badgeText;
  const headerSocialBg = hasCustomBg
    ? "bg-black/35 hover:bg-black/50 backdrop-blur-md"
    : theme.socialBg;
  const headerSocialText = hasCustomBg ? "text-white" : theme.socialText;
  const footerTextClass = hasCustomBg ? "text-white/80" : theme.footerText;

  return (
    <div
      className={`${hasCustomBg ? "bg-slate-950" : theme.pageBg} ${
        isPreview
          ? "min-h-full px-4 py-7"
          : "min-h-screen px-4 py-10 sm:py-14"
      } relative flex flex-col items-center transition-colors duration-300`}
      style={
        hasCustomBg
          ? {
              backgroundImage: `url("${profile.backgroundImageUrl}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundAttachment: isPreview ? "scroll" : "fixed",
            }
          : undefined
      }
    >
      {hasCustomBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black/55"
        />
      )}

      <div
        className={`relative z-10 w-full ${
          isPreview
            ? "max-w-[320px]"
            : isFullCustomHtml
              ? "max-w-[680px]"
              : "max-w-[540px]"
        } flex flex-1 flex-col items-center`}
      >
        {/* Botones superiores en la vista pública */}
        {!isPreview && (
          <div className="mb-4 flex w-full items-center justify-end gap-2">
            {profile.qrImageUrl && (
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium backdrop-blur-md transition cursor-pointer ${headerSocialBg} ${headerSocialText}`}
                aria-label="Ver código QR"
              >
                <QrCode size={14} />
                QR
              </button>
            )}
            <button
              type="button"
              onClick={handleShare}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium backdrop-blur-md transition cursor-pointer ${headerSocialBg} ${headerSocialText}`}
              aria-label="Compartir perfil"
            >
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? "Enlace copiado" : "Compartir"}
            </button>
          </div>
        )}

        {isFullCustomHtml ? (
          <div className="w-full flex-1">
            <CustomHtmlBlock
              html={profile.customHtml}
              mode={mode}
              fullPage
            />
          </div>
        ) : (
          <>
            {/* Avatar */}
            <div
              className={`${
                isPreview ? "h-20 w-20 text-xl" : "h-24 w-24 text-2xl"
              } relative mb-4 flex items-center justify-center overflow-hidden rounded-full ${resolveAvatarColorClass(
                profile.avatarColor
              )} font-semibold text-white ring-1 ring-black/10`}
            >
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{getInitials(profile.displayName)}</span>
              )}
            </div>

            {/* Nombre y handle */}
            <div className="text-center">
              <h1
                className={`inline-flex items-center gap-1.5 font-bold tracking-tight ${
                  isPreview ? "text-lg" : "text-2xl"
                } ${headerTextPrimary}`}
              >
                <span>{profile.displayName || "Tu Nombre"}</span>
                {profile.verified && (
                  <BadgeCheck
                    size={isPreview ? 16 : 19}
                    className="shrink-0 opacity-80"
                  />
                )}
              </h1>

              <p
                className={`mt-1 text-xs font-medium ${headerBadgeText} inline-block rounded-full px-2.5 py-0.5 ${headerBadgeBg}`}
              >
                linnk.pro/{profile.username}
              </p>

              {profile.bio && (
                <p
                  className={`mx-auto mt-3 max-w-md whitespace-pre-line leading-relaxed ${
                    isPreview ? "text-xs" : "text-sm"
                  } ${headerTextSecondary}`}
                >
                  {profile.bio}
                </p>
              )}
            </div>

            {/* Iconos de redes sociales */}
            {profile.socials.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {profile.socials.map((social, index) => (
                  <a
                    key={`${social.platform}-${index}`}
                    href={isPreview ? undefined : social.url}
                    target={isPreview ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (isPreview) e.preventDefault();
                    }}
                    title={social.platform}
                    className={`${
                      isPreview ? "h-8 w-8" : "h-10 w-10"
                    } inline-flex items-center justify-center rounded-full transition ${headerSocialBg} ${headerSocialText}`}
                  >
                    <SocialIcon
                      platform={social.platform}
                      size={isPreview ? 15 : 18}
                    />
                  </a>
                ))}
              </div>
            )}

            {/* Bloque HTML personalizado (posición: arriba de los enlaces) */}
            {hasCustomHtml && htmlPosition === "top" && (
              <div className="mt-6 w-full">
                <CustomHtmlBlock html={profile.customHtml} mode={mode} />
              </div>
            )}

            {/* Lista de enlaces */}
            {(activeLinks.length > 0 || !hasCustomHtml) && (
              <div className="mt-6 flex w-full flex-col gap-3">
                {activeLinks.length === 0 ? (
                  <div
                    className={`rounded-2xl border border-dashed px-5 py-8 text-center text-sm ${theme.cardBorder} ${theme.textSecondary}`}
                  >
                    Aún no hay enlaces publicados.
                  </div>
                ) : (
                  activeLinks.map((link) => {
                    const btnClass = getButtonClasses(
                      profile.buttonStyle,
                      theme,
                      link.featured
                    );
                    return (
                      <a
                        key={link.id}
                        href={isPreview ? undefined : link.url}
                        target={isPreview ? undefined : "_blank"}
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (isPreview) {
                            e.preventDefault();
                          } else {
                            handleLinkClick(link.id);
                          }
                        }}
                        className={`group flex w-full items-center gap-3.5 ${
                          isPreview ? "px-3.5 py-3" : "px-5 py-4"
                        } transition-all duration-200 ${btnClass}`}
                      >
                        <span
                          className={`${
                            isPreview ? "text-lg" : "text-xl"
                          } shrink-0 select-none`}
                          aria-hidden="true"
                        >
                          {link.icon || "🔗"}
                        </span>

                        <div className="min-w-0 flex-1 text-left">
                          <div
                            className={`truncate font-semibold ${
                              isPreview ? "text-xs" : "text-[15px]"
                            }`}
                          >
                            {link.title}
                          </div>
                          {link.subtitle && (
                            <div
                              className={`mt-0.5 truncate ${
                                isPreview ? "text-[11px]" : "text-xs"
                              } ${
                                link.featured ? "opacity-80" : theme.cardSubtext
                              }`}
                            >
                              {link.subtitle}
                            </div>
                          )}
                        </div>

                        <ArrowUpRight
                          size={isPreview ? 15 : 18}
                          className="shrink-0 opacity-50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                        />
                      </a>
                    );
                  })
                )}
              </div>
            )}

            {/* Bloque HTML personalizado (posición: debajo de los enlaces) */}
            {hasCustomHtml && htmlPosition === "bottom" && (
              <div className="mt-6 w-full">
                <CustomHtmlBlock html={profile.customHtml} mode={mode} />
              </div>
            )}

            {/* Imagen QR del perfil (si tiene QR personalizado o migrado) */}
            {profile.qrImageUrl && (
              <div className="mt-7 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPreview) setQrModalOpen(true);
                  }}
                  className={`group flex flex-col items-center rounded-2xl border border-white/25 bg-white/95 p-3 shadow-lg transition ${
                    isPreview
                      ? "cursor-default"
                      : "hover:scale-[1.02] cursor-pointer"
                  }`}
                  title={isPreview ? "Código QR" : "Ampliar código QR"}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={profile.qrImageUrl}
                    alt={`Código QR de ${profile.displayName}`}
                    className={`${
                      isPreview ? "h-24 w-24" : "h-36 w-36"
                    } rounded-lg object-contain`}
                  />
                  <span className="mt-1.5 text-[11px] font-semibold text-slate-600">
                    Código QR
                  </span>
                </button>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="mt-auto pt-10 text-center">
          {isPreview ? (
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${footerTextClass}`}
            >
              <BrandMark size={12} />
              Linnk.Pro
            </span>
          ) : (
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition hover:opacity-100 ${headerBadgeBg} ${headerBadgeText}`}
            >
              <BrandMark size={13} />
              Crea tu página en <strong>Linnk.Pro</strong>
            </Link>
          )}
        </div>
      </div>

      {qrModal}
    </div>
  );
}
