"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Check, Share2 } from "lucide-react";
import { SocialIcon } from "@/components/SocialIcon";
import { getButtonClasses, THEMES } from "@/lib/themes";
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
  const theme = THEMES[profile.themeId] ?? THEMES.minimal;
  const activeLinks = profile.links.filter((l) => l.active);
  const isPreview = mode === "preview";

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
      className={`${theme.pageBg} ${
        isPreview
          ? "min-h-full px-4 py-7"
          : "min-h-screen px-4 py-10 sm:py-14"
      } relative flex flex-col items-center transition-colors duration-300`}
    >
      <div
        className={`w-full ${
          isPreview ? "max-w-[320px]" : "max-w-[540px]"
        } flex flex-1 flex-col items-center`}
      >
        {/* Botón compartir en la vista pública */}
        {!isPreview && (
          <div className="mb-4 flex w-full items-center justify-end">
            <button
              type="button"
              onClick={handleShare}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium backdrop-blur-md transition ${theme.socialBg} ${theme.socialText}`}
              aria-label="Compartir perfil"
            >
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? "Enlace copiado" : "Compartir"}
            </button>
          </div>
        )}

        {/* Avatar */}
        <div
          className={`${
            isPreview ? "h-20 w-20 text-xl" : "h-24 w-24 text-2xl"
          } relative mb-4 flex items-center justify-center overflow-hidden rounded-full bg-gradient-to-br ${
            profile.avatarColor || "from-violet-500 to-fuchsia-500"
          } font-bold text-white shadow-lg ring-4 ring-white/20`}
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
            } ${theme.textPrimary}`}
          >
            <span>{profile.displayName || "Tu Nombre"}</span>
            {profile.verified && (
              <BadgeCheck
                size={isPreview ? 17 : 20}
                className="text-sky-400 shrink-0"
              />
            )}
          </h1>

          <p
            className={`mt-1 text-xs font-medium ${theme.badgeText} inline-block rounded-full px-2.5 py-0.5 ${theme.badgeBg}`}
          >
            linnk.pro/{profile.username}
          </p>

          {profile.bio && (
            <p
              className={`mx-auto mt-3 max-w-md whitespace-pre-line leading-relaxed ${
                isPreview ? "text-xs" : "text-sm"
              } ${theme.textSecondary}`}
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
                } inline-flex items-center justify-center rounded-full transition ${theme.socialBg} ${theme.socialText}`}
              >
                <SocialIcon
                  platform={social.platform}
                  size={isPreview ? 15 : 18}
                />
              </a>
            ))}
          </div>
        )}

        {/* Lista de enlaces */}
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

        {/* Footer */}
        <div className="mt-auto pt-10 text-center">
          {isPreview ? (
            <span className={`text-[11px] font-medium ${theme.footerText}`}>
              Hecho con linnk.pro
            </span>
          ) : (
            <Link
              href="/register"
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition hover:opacity-100 ${theme.badgeBg} ${theme.badgeText}`}
            >
              Crea tu propia URL en <strong>linnk.pro</strong>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
