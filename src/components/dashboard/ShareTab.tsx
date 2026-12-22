"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Check, Copy, Download, ExternalLink, QrCode } from "lucide-react";

interface ShareTabProps {
  username: string;
  displayName: string;
  onNotify: (msg: string) => void;
}

export function ShareTab({ username, displayName, onNotify }: ShareTabProps) {
  const [origin, setOrigin] = useState("https://linnk.pro");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const publicUrl = `${origin}/${username}`;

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
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `linnk-pro-${username}-qr.png`;
    a.click();
    onNotify("Código QR descargado");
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
          <div className="flex flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800">
            <span className="truncate">{publicUrl}</span>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-600 cursor-pointer"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copiado" : "Copiar URL"}
          </button>
          <Link
            href={`/${username}`}
            target="_blank"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Abrir
            <ExternalLink size={14} />
          </Link>
        </div>
      </div>

      {/* Código QR */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="flex h-48 w-48 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-inner">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`Código QR de ${displayName}`}
                className="h-full w-full"
              />
            ) : (
              <QrCode size={48} className="text-slate-300" />
            )}
          </div>

          <div className="text-center sm:text-left">
            <h3 className="text-base font-bold text-slate-900">
              Código QR de tu perfil
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Ideal para tarjetas de presentación, flyers, menús, empaques o
              presentaciones. Cualquier persona que lo escanee irá directo a{" "}
              <strong className="text-slate-700">linnk.pro/{username}</strong>.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!qrDataUrl}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50 cursor-pointer"
              >
                <Download size={14} />
                Descargar QR (PNG)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
