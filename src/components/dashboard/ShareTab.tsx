"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  Trash2,
  Upload,
} from "lucide-react";
import type { DashboardProfile } from "@/types";

interface ShareTabProps {
  username: string;
  displayName: string;
  qrImageUrl: string;
  onProfileChange: (profile: DashboardProfile) => void;
  onNotify: (msg: string) => void;
}

export function ShareTab({
  username,
  displayName,
  qrImageUrl,
  onProfileChange,
  onNotify,
}: ShareTabProps) {
  const [origin, setOrigin] = useState("https://linnk.pro");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [savingQr, setSavingQr] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const publicUrl = `${origin}/${username}`;
  const activeQrSrc = qrImageUrl || qrDataUrl;

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    QRCode.toDataURL(publicUrl, {
      width: 512,
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [publicUrl]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      onNotify("URL copiada al portapapeles");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignorar
    }
  }

  function handleDownloadQr() {
    if (!activeQrSrc) return;
    const a = document.createElement("a");
    a.href = activeQrSrc;
    a.download = `linnk-pro-${username}-qr.png`;
    a.click();
    onNotify("Código QR descargado");
  }

  async function saveCustomQr(nextUrl: string, msg: string) {
    setQrError(null);
    setSavingQr(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrImageUrl: nextUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQrError(data.error || "No pudimos actualizar la imagen QR.");
        return;
      }
      if (data.profile) {
        onProfileChange(data.profile);
        onNotify(msg);
      }
    } catch {
      setQrError("Error de conexión al guardar la imagen QR.");
    } finally {
      setSavingQr(false);
    }
  }

  function handleQrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setQrError("Selecciona una imagen válida (PNG, JPG, WebP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/png");
        saveCustomQr(dataUrl, "Imagen QR personalizada guardada");
      };
      img.onerror = () => setQrError("No pudimos leer la imagen QR.");
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-5">
      {/* URL compartible */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900">Tu enlace público</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Compártelo en tu biografía de Instagram, TikTok, X, YouTube o WhatsApp.
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="flex flex-1 items-center rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm font-semibold text-zinc-800">
            <span className="truncate">{publicUrl}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 cursor-pointer"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copiado" : "Copiar URL"}
            </button>
            <Link
              href={`/${username}`}
              target="_blank"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-4 py-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
            >
              Abrir
              <ExternalLink size={14} />
            </Link>
          </div>
        </div>
      </div>

      {/* Código QR */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="flex h-48 w-48 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-inner">
            {activeQrSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeQrSrc}
                alt={`Código QR de ${displayName}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <QrCode size={48} className="text-slate-300" />
            )}
          </div>

          <div className="text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h3 className="text-base font-bold text-slate-900">
                Código QR de tu perfil
              </h3>
              {qrImageUrl && (
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-700">
                  Personalizado
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {qrImageUrl
                ? "Estás mostrando una imagen QR personalizada (subida o migrada) en tu perfil público."
                : "Ideal para tarjetas de presentación, flyers, menús o empaques. Cualquier persona que lo escanee irá directo a "}
              {!qrImageUrl && (
                <strong className="text-slate-700">
                  linnk.pro/{username}
                </strong>
              )}
              {!qrImageUrl && "."}
            </p>

            {qrError && (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {qrError}
              </p>
            )}

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-start">
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!activeQrSrc}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-3 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 sm:w-auto sm:py-2.5 cursor-pointer"
              >
                <Download size={14} />
                Descargar QR (PNG)
              </button>

              <label className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3.5 py-3 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 sm:w-auto sm:py-2.5 cursor-pointer">
                <Upload size={14} />
                {savingQr
                  ? "Guardando..."
                  : qrImageUrl
                    ? "Cambiar imagen QR"
                    : "Subir QR propio"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={savingQr}
                  onChange={handleQrUpload}
                  className="hidden"
                />
              </label>

              {qrImageUrl && (
                <button
                  type="button"
                  disabled={savingQr}
                  onClick={() =>
                    saveCustomQr("", "Se restauró el QR automático")
                  }
                  className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-zinc-200 px-3 py-3 text-xs font-semibold text-zinc-600 hover:bg-rose-50 hover:text-rose-600 sm:w-auto sm:py-2.5 cursor-pointer"
                >
                  <Trash2 size={13} />
                  Usar automático
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
