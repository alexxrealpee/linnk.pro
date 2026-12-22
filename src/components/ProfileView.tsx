"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  Download,
  QrCode,
  Share2,
  X,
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

export function ProfileView({ profile, mode = "public" }: ProfileViewProps) {
  const [copied, setCopied] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const theme = THEMES[profile.themeId] ?? THEMES.minimal;
  const activeLinks = profile.links.filter((l) => l.active);
  const isPreview = mode === "preview";
  const hasCustomBg = Boolean(profile.backgroundImageUrl);
  const hasCustomHtml = Boolean(profile.customHtml?.trim());
  const htmlPosition = profile.customHtmlPosition || "top";
  const isFullCustomHtml = hasCustomHtml && htmlPosition === "full";

  const headerTextPrimary = hasCustomBg ? "text-white drop-shadow-sm" : theme.textPrimary;
  const headerTextSecondary = hasCustomBg ? "text-white/85 drop-shadow-xs" : theme.textSecondary;
  const headerBadgeBg = hasCustomBg ? "bg-black/35 backdrop-blur-md" : theme.badgeBg;
  const headerBadgeText = hasCustomBg ? "text-white" : theme.badgeText;
  const headerSocialBg = hasCustomBg
    ? "bg-black/35 hover:bg-black/50 backdrop-blur-md"
    : theme.socialBg;
  const headerSocialText = hasCustomBg ? "text-white" : theme.socialText;
  const footerTextClass = hasCustomBg ? "text-white/80" : theme.footerText;

  function handleDownloadQr() {
    if (!profile.qrImageUrl) return;
    const a = document.createElement("a");
    a.href = profile.qrImageUrl;
    a.download = `linnk-pro-${profile.username}-qr.png`;
    a.click();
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
          title: `${profile.displayName} | linnk.pro`,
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
      // Ignorar si el navegador no permite portapapeles
    }
  }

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

      {/* Modal QR ampliado */}
      {!isPreview && qrModalOpen && profile.qrImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setQrModalOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                Código QR
              </span>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>
            </div>
            <div className="mx-auto flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.qrImageUrl}
                alt={`Código QR de ${profile.displayName}`}
                className="h-56 w-56 object-contain"
              />
            </div>
            <p className="mt-3 text-xs font-medium text-slate-500">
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
      )}
    </div>
  );
}
