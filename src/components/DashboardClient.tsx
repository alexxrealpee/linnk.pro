"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Check,
  Sparkles,
  Copy,
  ExternalLink,
  Link2,
  LogOut,
  Palette,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ProfileView } from "@/components/ProfileView";
import { AnalyticsTab } from "@/components/dashboard/AnalyticsTab";
import { AppearanceTab } from "@/components/dashboard/AppearanceTab";
import { HtmlTab } from "@/components/dashboard/HtmlTab";
import { LinksTab } from "@/components/dashboard/LinksTab";
import { ShareTab } from "@/components/dashboard/ShareTab";
import { resolveAvatarColorClass } from "@/lib/themes";
import type { DashboardProfile } from "@/types";

type TabId = "links" | "appearance" | "html" | "analytics" | "share";

const TAB_META: Record<TabId, { title: string; subtitle: string }> = {
  links: {
    title: "Tus enlaces",
    subtitle: "Agrega, ordena y activa los botones de tu perfil.",
  },
  html: {
    title: "Diseño por chat con IA",
    subtitle: "Describe tu estilo y revisa el resultado antes de guardarlo.",
  },
  share: {
    title: "Compartir y QR",
    subtitle: "Copia tu enlace público o descarga tu código QR.",
  },
  analytics: {
    title: "Analíticas",
    subtitle: "Revisa visitas, clics y conversión en tiempo real.",
  },
  appearance: {
    title: "Perfil y apariencia",
    subtitle: "Personaliza tu foto, biografía, tema, fondo y redes.",
  },
};

export function DashboardClient({
  initialProfile,
}: {
  initialProfile: DashboardProfile;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<DashboardProfile>(initialProfile);
  const [previewOverrides, setPreviewOverrides] = useState<
    Partial<DashboardProfile>
  >({});
  const [activeTab, setActiveTab] = useState<TabId>("links");
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab === "ia" || tab === "html") setActiveTab("html");
  }, []);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const designing = activeTab === "html";
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const screen = window.matchMedia("(min-width: 64rem)");
    const syncPreview = () => {
      setDesktop(screen.matches);
      if (screen.matches) setMobilePreviewOpen(false);
    };
    syncPreview();
    screen.addEventListener("change", syncPreview);
    return () => screen.removeEventListener("change", syncPreview);
  }, []);
  const previewProfile: DashboardProfile = { ...profile, ...previewOverrides };

  function handleProfileUpdate(nextProfile: DashboardProfile) {
    setProfile((prev) => ({
      ...nextProfile,
      analytics: nextProfile.analytics ?? prev.analytics,
    }));
  }

  function handleTabChange(nextTab: TabId) {
    setActiveTab(nextTab);
    setPreviewOverrides({});
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handlePreviewPatch(patch: Partial<DashboardProfile>) {
    setPreviewOverrides((prev) => ({ ...prev, ...patch }));
  }

  function handleClearPreviewKeys(keys: (keyof DashboardProfile)[]) {
    setPreviewOverrides((prev) => {
      const next = { ...prev };
      for (const key of keys) {
        delete next[key];
      }
      return next;
    });
  }

  function notify(message: string) {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2400);
  }

  async function handleCopyPublicUrl() {
    const url = `${window.location.origin}/${profile.username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      notify("Enlace copiado");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignorar
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const desktopTabs: { id: TabId; label: string; icon: typeof Link2 }[] = [
    { id: "links", label: "Enlaces", icon: Link2 },
    { id: "appearance", label: "Apariencia", icon: Palette },
    { id: "html", label: "Diseño por chat con IA", icon: Sparkles },
    { id: "analytics", label: "Analíticas", icon: BarChart3 },
    { id: "share", label: "Compartir & QR", icon: QrCode },
  ];

  // Orden del dock inferior móvil inspirado en la cápsula flotante oscura con avatar a la derecha
  const mobileDockItems: {
    id: TabId;
    label: string;
    icon?: typeof Link2;
    isAvatar?: boolean;
  }[] = [
    { id: "links", label: "Enlaces", icon: Link2 },
    { id: "html", label: "Chat IA", icon: Sparkles },
    { id: "share", label: "Compartir", icon: QrCode },
    { id: "analytics", label: "Analíticas", icon: BarChart3 },
    { id: "appearance", label: "Perfil", isAvatar: true },
  ];

  const initials = (previewProfile.displayName || previewProfile.username || "LP")
    .trim()
    .slice(0, 2)
    .toUpperCase();
  const isSuperAdmin =
    (profile.email || "").trim().toLowerCase() === "alexxrealpee@gmail.com";

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3.5 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/">
              <BrandLogo size="sm" />
            </Link>

            <div className="hidden items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 py-1 pl-3 pr-1.5 text-xs md:flex">
              <span className="text-zinc-500">URL:</span>
              <Link
                href={`/${profile.username}`}
                target="_blank"
                className="font-semibold text-zinc-950 hover:underline"
              >
                linnk.pro/{profile.username}
              </Link>
              <button
                type="button"
                onClick={handleCopyPublicUrl}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 transition hover:bg-zinc-950 hover:text-white cursor-pointer"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {isSuperAdmin && (
              <Link
                href="/admin"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-zinc-950 bg-white px-3 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-950 hover:text-white active:scale-95"
                title="Panel de Administración"
              >
                <ShieldCheck size={14} />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobilePreviewOpen(true)}
              className={designing ? "hidden" : "inline-flex h-9 items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-800 transition active:scale-95 lg:hidden cursor-pointer"}
            >
              <Smartphone size={14} />
              <span>Vista previa</span>
            </button>

            <Link
              href={`/${profile.username}`}
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-zinc-950 px-3.5 text-xs font-semibold text-white transition hover:bg-zinc-800 active:scale-95"
            >
              <span className="hidden sm:inline">Ver página</span>
              <span className="sm:hidden">Abrir</span>
              <ExternalLink size={13} />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 sm:w-auto sm:gap-1.5 sm:px-3 cursor-pointer"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout (pb-28 en móvil para dejar aire sobre el menú flotante inferior) */}
      <main className={`mx-auto grid max-w-7xl gap-8 px-3.5 pt-4 pb-28 sm:px-6 sm:py-7 md:pb-10 ${designing ? "lg:grid-cols-[minmax(0,1fr)_320px]" : "lg:grid-cols-12"}`}>
        {/* Left: Tabs & Editor */}
        <div className={designing ? "min-w-0" : "min-w-0 lg:col-span-7 xl:col-span-8"}>
          {/* Barra rápida de URL + encabezado de sección en celular */}
          <div className={designing ? "hidden" : "mb-4 space-y-3.5 md:hidden"}>
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-200 bg-white p-2 pl-3.5 shadow-2xs">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <Link
                  href={`/${profile.username}`}
                  target="_blank"
                  className="truncate text-xs font-semibold text-zinc-900"
                >
                  linnk.pro/{profile.username}
                </Link>
              </div>
              <button
                type="button"
                onClick={handleCopyPublicUrl}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white transition active:scale-95 cursor-pointer"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>

            <div className="px-0.5">
              <h1 className="text-lg font-bold tracking-tight text-zinc-950">
                {TAB_META[activeTab].title}
              </h1>
              <p className="text-xs text-zinc-500">
                {TAB_META[activeTab].subtitle}
              </p>
            </div>
          </div>

          {/* Desktop/Tablet Tabs Navigation (oculta en celular) */}
          <div className="mb-6 hidden gap-1.5 overflow-x-auto rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-2xs md:flex">
            {desktopTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-1.5 xl:px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? "bg-zinc-950 text-white shadow-2xs"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                  }`}
                >
                  <Icon size={15} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "links" && (
            <button type="button" onClick={() => handleTabChange("html")}
              className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white">
              <Sparkles size={16} /> Diseñar por chat con IA
            </button>
          )}
          {activeTab === "links" && (
            <LinksTab
              links={profile.links}
              onLinksChange={(links) =>
                setProfile((prev) => ({ ...prev, links }))
              }
              onNotify={notify}
            />
          )}

          {activeTab === "appearance" && (
            <AppearanceTab
              profile={profile}
              previewProfile={previewProfile}
              onProfileChange={handleProfileUpdate}
              onPreviewPatch={handlePreviewPatch}
              onClearPreviewKeys={handleClearPreviewKeys}
              onNotify={notify}
            />
          )}

          {activeTab === "html" && (
            <HtmlTab
              onExpand={() => setMobilePreviewOpen(true)}
              profile={profile}
              onProfileChange={handleProfileUpdate}
              onPreviewPatch={handlePreviewPatch}
              onClearPreviewKeys={handleClearPreviewKeys}
              onNotify={notify}
            />
          )}

          {activeTab === "analytics" && <AnalyticsTab profile={profile} />}

          {activeTab === "share" && (
            <ShareTab
              username={profile.username}
              displayName={profile.displayName}
              qrImageUrl={profile.qrImageUrl}
              onProfileChange={handleProfileUpdate}
              onNotify={notify}
            />
          )}
        </div>

        {/* Right: Sticky Live Mobile Preview */}
        {desktop && <aside className={designing ? "hidden lg:block" : "hidden lg:col-span-5 lg:block xl:col-span-4"} aria-label="Vista previa de tu tarjeta Link Pro">
          <div className="sticky top-24 flex flex-col items-center">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-zinc-500">
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-950" />
              Vista previa en tiempo real
            </div>

            <div className="h-[620px] w-[310px] overflow-hidden rounded-[2.6rem] border-[8px] border-zinc-950 bg-zinc-950 shadow-sm">
              <div className="mx-auto mt-2 mb-1 h-3.5 w-20 rounded-full bg-zinc-900" />
              <div className="preview-scroll h-[582px] overflow-y-auto rounded-[2rem] bg-white">
                <ProfileView
                  profile={previewProfile}
                  mode="preview"
                />
              </div>
            </div>
          </div>
        </aside>}
      </main>

      {/* Menú Inferior Flotante en Celular (Cápsula oscura estilo referencia) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pt-2 pb-[calc(env(safe-area-inset-bottom)+12px)] md:hidden">
        <nav
          aria-label="Navegación del panel"
          className="pointer-events-auto mx-auto flex h-[62px] max-w-[390px] items-center justify-between gap-1 rounded-full border border-white/10 bg-[#141619]/95 px-2 shadow-[0_14px_34px_rgba(0,0,0,0.36)] backdrop-blur-xl"
        >
          {mobileDockItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex h-[46px] flex-1 items-center justify-center rounded-full transition-all duration-200 active:scale-95 cursor-pointer ${
                  isActive
                    ? "bg-white/[0.12] text-white"
                    : "text-white/70 hover:text-white"
                }`}
              >
                {item.isAvatar ? (
                  <span className="relative inline-flex items-center justify-center">
                    <span
                      className={`flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-[11px] font-bold text-white transition ${
                        isActive
                          ? "ring-2 ring-white"
                          : "ring-[1.5px] ring-white/70"
                      } ${resolveAvatarColorClass(previewProfile.avatarColor)}`}
                    >
                      {previewProfile.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={previewProfile.avatarUrl}
                          alt={previewProfile.displayName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{initials}</span>
                      )}
                    </span>
                    <span
                      className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#141619] ${
                        isActive ? "bg-white" : "bg-emerald-400"
                      }`}
                    />
                  </span>
                ) : (
                  Icon && (
                    <Icon
                      size={22}
                      strokeWidth={isActive ? 2.35 : 1.95}
                      className="shrink-0"
                    />
                  )
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Preview Drawer */}
      {mobilePreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div className="relative flex flex-col items-center">
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-950 shadow-lg active:scale-95 cursor-pointer"
            >
              <X size={14} />
              Cerrar vista previa
            </button>

            <div className="h-[75vh] max-h-[620px] w-[306px] overflow-hidden rounded-[2.6rem] border-[8px] border-zinc-950 bg-zinc-950 shadow-2xl">
              <div className="mx-auto mt-1.5 mb-1 h-3 w-16 rounded-full bg-zinc-900" />
              <div className="preview-scroll h-[calc(100%-22px)] overflow-y-auto rounded-[2rem] bg-white">
                <ProfileView
                  profile={previewProfile}
                  mode="preview"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification (elevado sobre la cápsula inferior en móvil) */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-xl md:right-5 md:bottom-5 md:left-auto md:translate-x-0 md:rounded-xl">
          <Check size={14} className="text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
