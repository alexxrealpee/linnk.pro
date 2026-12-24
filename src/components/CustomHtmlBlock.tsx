"use client";

import { useEffect, useMemo, useRef } from "react";

interface CustomHtmlBlockProps {
  html: string;
  mode?: "public" | "preview";
}

interface PublicDivPayload {
  bodyClass: string;
  innerHtml: string;
}

/**
 * Extrae estilos, fuentes y contenido cuando el usuario pega un documento completo
 * (<!DOCTYPE html> / <html>) o devuelve el fragmento directamente para renderizarlo
 * dentro de <div id="linnk-device-container"> con scroll 100% nativo del navegador.
 */
function buildPublicDivPayload(rawHtml: string): PublicDivPayload {
  const ssrMarker = `<script data-linnk-ssr-marker="1">(function(){var s=document.currentScript;if(s&&s.parentElement){s.parentElement.setAttribute('data-linnk-ssr-ran','1');}})();</script>`;

  if (!/^\s*(?:<!doctype\s+html|<html[\s>])/i.test(rawHtml)) {
    return {
      bodyClass: "",
      innerHtml: `${rawHtml}\n${ssrMarker}`,
    };
  }

  let headAssets = "";
  const headMatch = rawHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  if (headMatch) {
    const headContent = headMatch[1];
    const assetMatches = headContent.match(
      /<style\b[^>]*>[\s\S]*?<\/style>|<link\b[^>]*>|<script\b[^>]*>[\s\S]*?<\/script>/gi
    );
    if (assetMatches) {
      headAssets = assetMatches.join("\n");
    }
  }

  let bodyClass = "";
  let bodyStyleCss = "";
  let bodyInner = "";

  const bodyMatch = rawHtml.match(/<body([^>]*)>([\s\S]*?)<\/body>/i);
  if (bodyMatch) {
    const bodyAttrs = bodyMatch[1] || "";
    bodyInner = bodyMatch[2] || "";

    const classMatch = bodyAttrs.match(/\bclass\s*=\s*(["'])([\s\S]*?)\1/i);
    if (classMatch) {
      bodyClass = classMatch[2].trim();
    }

    const styleMatch = bodyAttrs.match(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/i);
    if (styleMatch && styleMatch[2].trim()) {
      bodyStyleCss = `<style>#linnk-device-container { ${styleMatch[2].trim()} }</style>`;
    }
  } else {
    bodyInner = rawHtml
      .replace(/<!doctype[^>]*>/gi, "")
      .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, "")
      .replace(/<\/?(?:html|body)[^>]*>/gi, "");
  }

  return {
    bodyClass,
    innerHtml: `${headAssets}\n${bodyStyleCss}\n${bodyInner}\n${ssrMarker}`,
  };
}

/**
 * Documento aislado únicamente para el teléfono de vista previa del Dashboard (310x582),
 * con scroll interno habilitado para respetar 100vh reales del dispositivo.
 */
function buildPreviewSrcDoc(rawHtml: string): string {
  const previewBaseStyle = `<base target="_blank" />
<style id="linnk-preview">
  html {
    margin: 0;
    padding: 0;
    width: 100%;
    overflow-x: hidden;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }
  body {
    margin: 0;
    padding: 0;
    width: 100%;
    min-height: 100vh;
  }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 9999px; }
</style>`;

  if (/^\s*(?:<!doctype\s+html|<html[\s>])/i.test(rawHtml)) {
    if (/<head[\s>]/i.test(rawHtml)) {
      return rawHtml.replace(/<head([^>]*)>/i, `<head$1>${previewBaseStyle}`);
    }
    return `${previewBaseStyle}\n${rawHtml}`;
  }

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${previewBaseStyle}
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
  }
  #linnk-device-container {
    width: 100%;
    min-height: 100vh;
    margin: 0;
    padding: 0;
  }
  img, video, iframe { max-width: 100%; }
</style>
</head>
<body>
<div id="linnk-device-container">${rawHtml}</div>
</body>
</html>`;
}

export function CustomHtmlBlock({
  html,
  mode = "public",
}: CustomHtmlBlockProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isPreview = mode === "preview";
  const trimmed = (html || "").trim();

  const publicPayload = useMemo(
    () => (trimmed && !isPreview ? buildPublicDivPayload(trimmed) : null),
    [trimmed, isPreview]
  );

  const previewSrcDoc = useMemo(
    () => (trimmed && isPreview ? buildPreviewSrcDoc(trimmed) : ""),
    [trimmed, isPreview]
  );

  // Ejecutar <script> solo si la página se abrió por navegación SPA en cliente
  // (en carga inicial SSR el navegador ya los ejecutó y marcó data-linnk-ssr-ran="1")
  useEffect(() => {
    if (isPreview || !publicPayload) return;
    const container = containerRef.current;
    if (!container) return;
    if (container.getAttribute("data-linnk-ssr-ran") === "1") return;

    container.setAttribute("data-linnk-ssr-ran", "1");
    const scripts = Array.from(container.querySelectorAll("script"));
    for (const oldScript of scripts) {
      if (oldScript.hasAttribute("data-linnk-ssr-marker")) continue;
      const freshScript = document.createElement("script");
      for (const attr of Array.from(oldScript.attributes)) {
        freshScript.setAttribute(attr.name, attr.value);
      }
      freshScript.textContent = oldScript.textContent;
      oldScript.parentNode?.replaceChild(freshScript, oldScript);
    }
  }, [isPreview, publicPayload]);

  if (!trimmed) return null;

  // En el Dashboard usamos iframe con scroll propio dentro del marco móvil de 582px
  if (isPreview) {
    return (
      <iframe
        title="Vista previa HTML personalizado"
        srcDoc={previewSrcDoc}
        sandbox="allow-scripts"
        scrolling="yes"
        className="m-0 block h-full min-h-[500px] w-full border-0 bg-transparent p-0 sm:h-[582px]"
      />
    );
  }

  // En la página pública (Instagram, TikTok, Facebook, Safari, Chrome) renderizamos
  // directamente dentro de un <div> real sin iframe para garantizar scroll táctil 100% nativo
  return (
    <>
      <div
        id="linnk-device-container"
        ref={containerRef}
        className={["m-0 block w-full p-0", publicPayload?.bodyClass || ""]
          .filter(Boolean)
          .join(" ")}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: publicPayload?.innerHtml || "" }}
      />
      <style>{`
        html {
          margin: 0;
          padding: 0;
          width: 100%;
          height: auto !important;
          min-height: 100%;
          overflow-x: hidden;
          overflow-y: auto !important;
          -webkit-overflow-scrolling: touch;
          touch-action: pan-y pinch-zoom;
        }
        body {
          margin: 0;
          padding: 0;
          width: 100%;
          height: auto !important;
          min-height: 100vh;
          min-height: 100svh;
          overflow-x: visible !important;
          overflow-y: visible !important;
          -webkit-overflow-scrolling: touch;
          touch-action: pan-y pinch-zoom;
        }
        #linnk-device-container {
          width: 100%;
          max-width: 100%;
          min-height: 100vh;
          min-height: 100svh;
          margin: 0;
          padding: 0;
          overflow-x: hidden;
          overflow-y: visible !important;
        }
        @supports (overflow-x: clip) {
          html, body, #linnk-device-container {
            overflow-x: clip !important;
          }
        }
      `}</style>
    </>
  );
}
