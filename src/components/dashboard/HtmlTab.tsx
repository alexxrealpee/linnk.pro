"use client";

import { useState } from "react";
import { Code2, Loader2, Save, Trash2 } from "lucide-react";
import type { CustomHtmlPosition, DashboardProfile } from "@/types";

interface HtmlTabProps {
  profile: DashboardProfile;
  onProfileChange: (profile: DashboardProfile) => void;
  onPreviewPatch: (patch: Partial<DashboardProfile>) => void;
  onClearPreviewKeys: (keys: (keyof DashboardProfile)[]) => void;
  onNotify: (msg: string) => void;
}

export const HTML_STARTER_SNIPPETS: {
  id: string;
  label: string;
  position: CustomHtmlPosition;
  code: string;
}[] = [
  {
    id: "card-bw",
    label: "Tarjeta destacada B&N",
    position: "top",
    code: `<div style="border:1px solid #18181b;border-radius:16px;padding:20px;background:#ffffff;color:#09090b;">
  <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#71717a;font-weight:600;">Disponible ahora</div>
  <h3 style="margin:6px 0 8px;font-size:17px;font-weight:700;">Agenda una sesión estratégica 1:1</h3>
  <p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#52525b;">Consultoría personalizada de 45 minutos para tu marca o proyecto digital.</p>
  <a href="https://cal.com" style="display:inline-block;background:#09090b;color:#ffffff;text-decoration:none;padding:9px 16px;border-radius:10px;font-size:12px;font-weight:600;">Reservar horario →</a>
</div>`,
  },
  {
    id: "grid-services",
    label: "Grilla de servicios",
    position: "bottom",
    code: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
  <div style="border:1px solid #e4e4e7;border-radius:14px;padding:14px;background:#fafafa;">
    <div style="font-size:13px;font-weight:700;color:#09090b;">Diseño Web</div>
    <div style="margin-top:4px;font-size:12px;color:#71717a;">Landing pages minimalistas de alta conversión.</div>
  </div>
  <div style="border:1px solid #e4e4e7;border-radius:14px;padding:14px;background:#fafafa;">
    <div style="font-size:13px;font-weight:700;color:#09090b;">Branding</div>
    <div style="margin-top:4px;font-size:12px;color:#71717a;">Identidad visual sobria y sistemas de diseño.</div>
  </div>
</div>`,
  },
  {
    id: "full-page",
    label: "Página completa HTML",
    position: "full",
    code: `<div style="padding:36px 20px;text-align:center;color:#09090b;background:#ffffff;border:1px solid #e4e4e7;border-radius:24px;">
  <div style="width:64px;height:64px;border-radius:999px;background:#09090b;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:20px;">LP</div>
  <h1 style="margin:16px 0 6px;font-size:24px;font-weight:800;letter-spacing:-0.03em;">Estudio Minimal</h1>
  <p style="margin:0 auto 24px;max-width:340px;font-size:13px;color:#71717a;line-height:1.5;">Arquitectura digital y dirección creativa. Diseñado 100% con mi propio código HTML.</p>
  <div style="display:flex;flex-direction:column;gap:10px;max-width:360px;margin:0 auto;">
    <a href="https://instagram.com" style="padding:13px 18px;border-radius:12px;background:#09090b;color:#fff;text-decoration:none;font-size:13px;font-weight:600;">Portafolio & Proyectos ↗</a>
    <a href="https://wa.me/573001234567" style="padding:13px 18px;border-radius:12px;border:1px solid #d4d4d8;background:#fff;color:#09090b;text-decoration:none;font-size:13px;font-weight:600;">Escribir por WhatsApp ↗</a>
  </div>
</div>`,
  },
];

export function HtmlTab({
  profile,
  onProfileChange,
  onPreviewPatch,
  onClearPreviewKeys,
  onNotify,
}: HtmlTabProps) {
  const [customHtml, setCustomHtml] = useState(profile.customHtml || "");
  const [position, setPosition] = useState<CustomHtmlPosition>(
    profile.customHtmlPosition || "top"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveHtml(nextHtml: string, nextPos: CustomHtmlPosition) {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customHtml: nextHtml,
          customHtmlPosition: nextPos,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No pudimos guardar el bloque HTML.");
        return;
      }
      if (data.profile) {
        onProfileChange(data.profile);
        onClearPreviewKeys(["customHtml", "customHtmlPosition"]);
        onNotify(nextHtml.trim() ? "Bloque HTML guardado" : "Bloque HTML eliminado");
      }
    } catch {
      setError("Error de conexión al guardar el bloque HTML.");
    } finally {
      setSaving(false);
    }
  }

  function handleChangeHtml(val: string) {
    setCustomHtml(val);
    onPreviewPatch({ customHtml: val, customHtmlPosition: position });
  }

  function handleChangePosition(nextPos: CustomHtmlPosition) {
    setPosition(nextPos);
    onPreviewPatch({ customHtml, customHtmlPosition: nextPos });
  }

  function handleApplySnippet(snippet: (typeof HTML_STARTER_SNIPPETS)[number]) {
    setCustomHtml(snippet.code);
    setPosition(snippet.position);
    onPreviewPatch({
      customHtml: snippet.code,
      customHtmlPosition: snippet.position,
    });
  }

  const positions: { id: CustomHtmlPosition; label: string; desc: string }[] = [
    {
      id: "top",
      label: "Arriba de enlaces",
      desc: "Se muestra debajo de tu bio y encima de tus botones.",
    },
    {
      id: "bottom",
      label: "Debajo de enlaces",
      desc: "Se muestra al final de tu lista de enlaces.",
    },
    {
      id: "full",
      label: "Diseño 100% HTML",
      desc: "Reemplaza toda la tarjeta por tu propio código HTML/CSS.",
    },
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void saveHtml(customHtml, position);
      }}
      className="space-y-5"
    >
      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <Code2 size={16} />
              Bloque HTML personalizado
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Pega tu propio código HTML y CSS (`&lt;style&gt;`, tarjetas,
              botones, embeds o diseño libre) y previsualízalo al instante.
            </p>
          </div>

          {customHtml.trim() && (
            <button
              type="button"
              onClick={() => {
                setCustomHtml("");
                onPreviewPatch({ customHtml: "" });
                void saveHtml("", position);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 size={13} />
              Limpiar HTML
            </button>
          )}
        </div>

        {/* Selector de modo / posición */}
        <div className="mt-5">
          <label className="mb-2 block text-xs font-medium text-zinc-600">
            Modo de visualización
          </label>
          <div className="grid gap-2 sm:grid-cols-3">
            {positions.map((opt) => {
              const active = position === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleChangePosition(opt.id)}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    active
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-800 hover:bg-zinc-100"
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div
                    className={`mt-0.5 text-[11px] leading-snug ${
                      active ? "text-zinc-300" : "text-zinc-500"
                    }`}
                  >
                    {opt.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plantillas rápidas */}
        <div className="mt-5">
          <span className="mb-1.5 block text-xs font-medium text-zinc-600">
            Plantillas base (opcional)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {HTML_STARTER_SNIPPETS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleApplySnippet(s)}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-950 hover:text-zinc-950 cursor-pointer"
              >
                + {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Editor de código */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-zinc-600">
              Tu código HTML / CSS
            </label>
            <span className="text-[11px] text-zinc-400">
              {customHtml.length.toLocaleString("es-ES")} caracteres
            </span>
          </div>
          <textarea
            rows={14}
            value={customHtml}
            onChange={(e) => handleChangeHtml(e.target.value)}
            spellCheck={false}
            placeholder={`<!-- Pega aquí tu bloque HTML -->\n<div style="padding:16px;border:1px solid #09090b;border-radius:14px;">\n  <h3>Mi bloque personalizado</h3>\n</div>`}
            className="w-full rounded-xl border border-zinc-300 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 outline-none focus:border-zinc-950"
          />
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Guardar bloque HTML
          </button>
        </div>
      </div>
    </form>
  );
}
