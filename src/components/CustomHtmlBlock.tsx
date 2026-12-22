"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

interface CustomHtmlBlockProps {
  html: string;
  mode?: "public" | "preview";
}

export function CustomHtmlBlock({
  html,
  mode = "public",
}: CustomHtmlBlockProps) {
  const reactId = useId();
  const frameId = useMemo(
    () => `linnk_html_${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`,
    [reactId]
  );
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const isPreview = mode === "preview";
  const minViewportHeight = isPreview ? 582 : 640;
  const [contentHeight, setContentHeight] = useState<number>(minViewportHeight);

  const trimmed = html.trim();

  const srcDoc = useMemo(() => {
    if (!trimmed) return "";

    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<base target="_blank" />
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    min-height: 100vh;
    background: transparent;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
    overflow-x: hidden;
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
<div id="linnk-device-container">${trimmed}</div>
<script>
(function() {
  var root = document.getElementById('linnk-device-container');
  var last = 0;
  function report() {
    var h = Math.max(
      root ? root.scrollHeight : 0,
      document.body ? document.body.scrollHeight : 0,
      document.documentElement ? document.documentElement.scrollHeight : 0
    );
    if (h > 0 && Math.abs(h - last) > 1) {
      last = h;
      parent.postMessage({ type: 'linnk-html-resize', frameId: '${frameId}', height: h }, '*');
    }
  }
  window.addEventListener('load', report);
  window.addEventListener('resize', report);
  if (typeof ResizeObserver !== 'undefined' && root) {
    new ResizeObserver(report).observe(root);
  }
  setTimeout(report, 40);
  setTimeout(report, 200);
  setTimeout(report, 700);
})();
</script>
</body>
</html>`;
  }, [trimmed, frameId]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (
        !iframeRef.current ||
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }
      const data = event.data as {
        type?: string;
        frameId?: string;
        height?: number;
      };
      if (data?.type !== "linnk-html-resize" || data.frameId !== frameId) {
        return;
      }
      const rawH = Number(data.height) || 0;
      if (rawH > 0) {
        setContentHeight(
          Math.min(Math.max(minViewportHeight, Math.ceil(rawH)), 12000)
        );
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [frameId, minViewportHeight]);

  if (!trimmed) return null;

  const sandboxPolicy = isPreview
    ? "allow-scripts"
    : "allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms";

  return (
    <div
      className={`m-0 w-full overflow-hidden p-0 ${
        isPreview ? "min-h-[582px]" : "min-h-dvh"
      }`}
    >
      <iframe
        ref={iframeRef}
        title="Diseño HTML personalizado"
        srcDoc={srcDoc}
        sandbox={sandboxPolicy}
        scrolling="no"
        style={{
          height: `${contentHeight}px`,
          minHeight: isPreview ? "582px" : "100dvh",
        }}
        className="m-0 block w-full border-0 bg-transparent p-0"
      />
    </div>
  );
}
