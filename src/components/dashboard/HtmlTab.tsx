"use client";

import { Redesign } from "@/components/Redesign";
import { redesignHtml } from "@/lib/html-redesign";
import { useState } from "react";
import { Maximize2, ChevronDown, Loader2, Save, Trash2 } from "lucide-react";
import type { DashboardProfile } from "@/types";

interface HtmlTabProps {
  preview: React.ReactNode;
  onExpand: () => void;
  profile: DashboardProfile;
  onProfileChange: (profile: DashboardProfile) => void;
  onPreviewPatch: (patch: Partial<DashboardProfile>) => void;
  onClearPreviewKeys: (keys: (keyof DashboardProfile)[]) => void;
  onNotify: (msg: string) => void;
}

export const HTML_STARTER_SNIPPETS: {
  id: string;
  label: string;
  code: string;
}[] = [
  {
    id: "div-base",
    label: " Contenedor <div> vacío",
    code: `<div style="width:100%;min-height:100vh;padding:32px 20px;background:#ffffff;color:#09090b;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
  <!-- Escribe o pega aquí todo tu diseño HTML -->
  <h1 style="margin:0;font-size:24px;font-weight:800;">Mi Diseño HTML</h1>
  <p style="margin:8px 0 0;font-size:14px;color:#71717a;">Abarca el 100% del dispositivo.</p>
</div>`,
  },
  {
    id: "full-light",
    label: "Tarjeta completa Blanca",
    code: `<div style="width:100%;min-height:100vh;padding:44px 22px;background:#ffffff;color:#09090b;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;">
  <div style="width:100%;max-width:380px;">
    <div style="width:72px;height:72px;border-radius:999px;background:#09090b;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:22px;">LP</div>
    <h1 style="margin:16px 0 6px;font-size:24px;font-weight:800;letter-spacing:-0.03em;">Estudio Minimal</h1>
    <p style="margin:0 auto 28px;font-size:13px;color:#71717a;line-height:1.5;">Arquitectura digital y dirección creativa.</p>
    <div style="display:flex;flex-direction:column;gap:10px;">
      <a href="https://instagram.com" style="padding:14px 18px;border-radius:12px;background:#09090b;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Portafolio & Proyectos ↗</a>
      <a href="https://wa.me/573001234567" style="padding:14px 18px;border-radius:12px;border:1px solid #d4d4d8;background:#ffffff;color:#09090b;text-decoration:none;font-size:13px;font-weight:600;">Contactar por WhatsApp ↗</a>
    </div>
  </div>
  <span style="font-size:11px;color:#a1a1aa;margin-top:32px;">Linnk.Pro</span>
</div>`,
  },
  {
    id: "full-dark",
    label: "Tarjeta completa Negra",
    code: `<div style="width:100%;min-height:100vh;padding:44px 22px;background:#09090b;color:#ffffff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;">
  <div style="width:100%;max-width:380px;">
    <div style="width:72px;height:72px;border-radius:999px;border:1px solid #27272a;background:#18181b;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:22px;">LP</div>
    <h1 style="margin:16px 0 6px;font-size:24px;font-weight:800;letter-spacing:-0.03em;">Estudio Minimal</h1>
    <p style="margin:0 auto 28px;font-size:13px;color:#a1a1aa;line-height:1.5;">Diseño 100% personalizado en HTML y CSS.</p>
    <div style="display:flex;flex-direction:column;gap:10px;">
      <a href="https://instagram.com" style="padding:14px 18px;border-radius:12px;background:#ffffff;color:#09090b;text-decoration:none;font-size:13px;font-weight:600;">Ver Portafolio ↗</a>
      <a href="https://wa.me/573001234567" style="padding:14px 18px;border-radius:12px;border:1px solid #27272a;background:#18181b;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Agendar llamada ↗</a>
    </div>
  </div>
  <span style="font-size:11px;color:#52525b;margin-top:32px;">Linnk.Pro</span>
</div>`,
  },
];

export function HtmlTab({
  preview,
  onExpand,
  profile,
  onProfileChange,
  onPreviewPatch,
  onClearPreviewKeys,
  onNotify,
}: HtmlTabProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [customHtml, setCustomHtml] = useState(profile.customHtml || "");
  const [previous, setPrevious] = useState<{
    html: string;
    style?: Pick<DashboardProfile, "themeId" | "buttonStyle">;
  }>();
  const [style, setStyle] =
    useState<Pick<DashboardProfile, "themeId" | "buttonStyle">>();
  const dirty =
    customHtml !== (profile.customHtml || "") ||
    (!customHtml.trim() &&
      style &&
      (style.themeId !== profile.themeId ||
        style.buttonStyle !== profile.buttonStyle));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveHtml(nextHtml: string) {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          nextHtml.trim()
            ? { customHtml: nextHtml, customHtmlPosition: "full" }
            : {
                ...style,
                ...(profile.customHtml?.trim() ? { customHtml: "" } : {}),
              },
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No pudimos guardar el diseño.");
        return;
      }
      if (data.profile) {
        setCustomHtml(data.profile.customHtml || "");
        setPrevious(undefined);
        onProfileChange(data.profile);
        onClearPreviewKeys([
          "customHtml",
          "customHtmlPosition",
          "themeId",
          "buttonStyle",
        ]);
        onNotify("Diseño guardado");
      }
    } catch {
      setError("Error de conexión al guardar el código HTML.");
    } finally {
      setSaving(false);
    }
  }

  function handleChangeHtml(val: string) {
    setPrevious(undefined);
    setStyle(undefined);
    onClearPreviewKeys(["themeId", "buttonStyle"]);
    setCustomHtml(val);
    onPreviewPatch({ customHtml: val, customHtmlPosition: "full" });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (saving || !dirty) return;
        if (
          !customHtml.trim() &&
          profile.customHtml?.trim() &&
          !window.confirm(
            "¿Quitar el HTML guardado y volver al perfil de enlaces?",
          )
        )
          return;
        void saveHtml(customHtml);
      }}
      className="space-y-5"
    >
      <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex min-h-[400px] flex-col h-[calc(100dvh-168px-env(safe-area-inset-bottom))] md:h-[calc(100dvh-188px)]">
          <div className="flex shrink-0 items-center gap-2 px-3 py-2 sm:px-5">
            <button
              type="button"
              className="mr-auto inline-flex items-center gap-1 text-xs font-semibold sm:text-sm"
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              Vista previa{" "}
              <ChevronDown
                size={15}
                className={collapsed ? "" : "rotate-180"}
              />
            </button>
            <button
              type="button"
              aria-label="Ampliar vista previa"
              onClick={onExpand}
              className="rounded-full p-2 hover:bg-zinc-100"
            >
              <Maximize2 size={16} />
            </button>
            {previous && (
              <button
                type="button"
                disabled={saving}
                className="text-xs underline"
                onClick={() => {
                  setCustomHtml(previous.html);
                  setStyle(previous.style);
                  onPreviewPatch({
                    customHtml: previous.html,
                    themeId: profile.themeId,
                    buttonStyle: profile.buttonStyle,
                    ...previous.style,
                  });
                  setPrevious(undefined);
                }}
              >
                Deshacer
              </button>
            )}
            <button
              type="submit"
              disabled={saving || !dirty}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 sm:w-auto sm:py-2.5 cursor-pointer"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              Guardar
            </button>
          </div>
          {!collapsed && (
            <div className="flex h-[34dvh] min-h-20 max-h-[480px] shrink items-center justify-center border-y border-zinc-200 bg-zinc-100 py-2">
              <div className="preview-scroll h-full w-full max-w-[370px] overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white shadow-sm [zoom:0.8] [&>div:has(iframe)]:min-h-0! [&>div:has(iframe)]:h-full! [&_iframe]:min-h-0! [&_iframe]:h-full!">
                {preview}
              </div>
            </div>
          )}
          {customHtml.length > 247000 ? (
            <p>Reduce el HTML a 247.000 caracteres para rediseñar.</p>
          ) : profile.profileLayout === "showcase" && !customHtml.trim() ? (
            <p className="my-4 text-sm">
              Elige el diseño minimalista en Apariencia para usar el chat con
              IA.
            </p>
          ) : (
            <Redesign
              profile={{ ...profile, ...style, customHtml }}
              htmlPreview
              published={false}
              disabled={saving}
              onDesign={(next) => {
                setPrevious({ html: customHtml, style });
                setStyle(next);
                if (customHtml.trim()) {
                  const html = redesignHtml(
                    customHtml,
                    next.themeId,
                    next.buttonStyle,
                  );
                  setCustomHtml(html);
                  onPreviewPatch({
                    customHtml: html,
                    customHtmlPosition: "full",
                  });
                } else onPreviewPatch(next);
              }}
            />
          )}
        </div>
        <details
          open={
            typeof window !== "undefined" &&
            new URLSearchParams(window.location.search).get("tab") === "html"
          }
          className="border-t border-zinc-200 p-4"
        >
          <summary className="cursor-pointer text-sm font-medium text-zinc-600">
            Opciones avanzadas · Editar HTML y CSS
          </summary>
          {customHtml.trim() && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleChangeHtml("")}
              className="mt-3 inline-flex items-center gap-2 text-xs text-zinc-600"
            >
              <Trash2 size={13} /> Volver al perfil de enlaces en la vista
              previa
            </button>
          )}
          {/* Plantillas base en un div full-device */}
          <div className="mt-5">
            <span className="mb-1.5 block text-xs font-medium text-zinc-600">
              Estructura base <code>&lt;div&gt;</code> (opcional)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {HTML_STARTER_SNIPPETS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleChangeHtml(s.code)}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-950 hover:text-zinc-950 cursor-pointer"
                >
                  +{s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Editor de código dentro del div del dispositivo */}
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-600">
                Código HTML / CSS del dispositivo
              </label>
              <span className="text-[11px] text-zinc-400">
                {customHtml.length.toLocaleString("es-ES")} caracteres
              </span>
            </div>
            <textarea
              rows={15}
              value={customHtml}
              onChange={(e) => handleChangeHtml(e.target.value)}
              spellCheck={false}
              placeholder={`<div style="width:100%;min-height:100vh;padding:32px 20px;background:#ffffff;color:#09090b;">\n  <!-- Pega aquí tu diseño HTML completo -->\n  <h1>Mi página personalizada</h1>\n</div>`}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 outline-none focus:border-zinc-950"
            />
          </div>
          <div className="mt-3 flex justify-end">
            {" "}
            <button
              type="submit"
              disabled={saving || !dirty}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 sm:w-auto sm:py-2.5 cursor-pointer"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              Guardar
            </button>
          </div>
        </details>
        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}
      </div>
    </form>
  );
}
