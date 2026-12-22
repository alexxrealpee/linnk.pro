"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Link2,
  LogOut,
  Palette,
  QrCode,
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
import type { DashboardProfile } from "@/types";

type TabId = "links" | "appearance" | "html" | "analytics" | "share";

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
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const previewProfile: DashboardProfile = { ...profile, ...previewOverrides };

  function handleTabChange(nextTab: TabId) {
    setActiveTab(nextTab);
    setPreviewOverrides({});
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

  const tabs: { id: TabId; label: string; icon: typeof Link2 }[] = [
    { id: "links", label: "Enlaces", icon: Link2 },
    { id: "appearance", label: "Apariencia", icon: Palette },
    { id: "html", label: "Bloque HTML", icon: Code2 },
    { id: "analytics", label: "Analíticas", icon: BarChart3 },
    { id: "share", label: "Compartir & QR", icon: QrCode },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 lg:hidden cursor-pointer"
            >
              <Smartphone size={14} />
              Vista previa
            </button>

            <Link
              href={`/${profile.username}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800"
            >
              Ver página
              <ExternalLink size={13} />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="mx-auto grid max-w-7xl gap-8 px-4 py-7 sm:px-6 lg:grid-cols-12">
        {/* Left: Tabs & Editor */}
        <div className="lg:col-span-7 xl:col-span-8">
          {/* Tabs Navigation */}
          <div className="mb-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? "bg-slate-950 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={15} />
                  {tab.label}
                </button>
              );
            })}
          </div>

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
              onProfileChange={setProfile}
              onPreviewPatch={handlePreviewPatch}
              onClearPreviewKeys={handleClearPreviewKeys}
              onNotify={notify}
            />
          )}

          {activeTab === "html" && (
            <HtmlTab
              profile={profile}
              onProfileChange={setProfile}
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
              onProfileChange={setProfile}
              onNotify={notify}
            />
          )}
        </div>

        {/* Right: Sticky Live Mobile Preview */}
        <aside className="hidden lg:col-span-5 lg:block xl:col-span-4">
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
                  forceHtmlCanvas={activeTab === "html"}
                />
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Preview Drawer */}
      {mobilePreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs lg:hidden">
          <div className="relative flex flex-col items-center">
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-lg cursor-pointer"
            >
              <X size={14} />
              Cerrar vista previa
            </button>

            <div className="h-[78vh] max-h-[640px] w-[310px] overflow-hidden rounded-[2.6rem] border-[8px] border-slate-900 bg-slate-900 shadow-2xl">
              <div className="preview-scroll h-full overflow-y-auto rounded-[2rem]">
                <ProfileView
                  profile={previewProfile}
                  mode="preview"
                  forceHtmlCanvas={activeTab === "html"}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white shadow-xl">
          <Check size={14} className="text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
