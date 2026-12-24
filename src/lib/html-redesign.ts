import type { ThemeId, ButtonStyle } from "@/types";

const palettes = {
  minimal: ["#fff", "#18181b", "#27272a", "#fff"],
  obsidian: ["#101014", "#fafafa", "#f4f4f5", "#18181b"],
  aurora: ["#f5f3ff", "#2e1065", "#6d28d9", "#fff"],
  sunset: ["#fff7ed", "#431407", "#b93812", "#fff"],
  forest: ["#ecfdf5", "#022c22", "#065f46", "#fff"],
  midnight: ["#10172a", "#f1f5ff", "#a5b4fc", "#111827"],
  paper: ["#faf6ed", "#392f25", "#674931", "#fff"],
  ocean: ["#effaff", "#082f49", "#03648e", "#fff"],
} satisfies Record<ThemeId, string[]>;

const radii = { pill: 999, rounded: 16, sharp: 2, outline: 12, shadow: 18 };
const root =
  ":is(#linnk-device-container,html:has(head>style#linnk-preview) body)";
const marker = '<style id="linnk-ai-style">';

export function redesignHtml(
  html: string,
  theme: ThemeId,
  button: ButtonStyle,
) {
  const [bg, ink, accent, contrast] = palettes[theme];
  const outline = button === "outline";
  const css = `${marker}
${root}, ${root} > :is(div,main,section,article) {
  background-color:${bg}!important;color:${ink}!important;
}
${root} > :is(div,main,section,article) :is(h1,h2,p,span):not(a *,button *,[class] *) {
  color:${ink}!important;
}
${root} #ar-perfil {--bg:${bg};--text:${ink};--muted:${ink};--line:${accent};}
${root} :is(a[href],button):not(.ar-project,.ar-whatsapp,.ar-chat) {
  background:${outline ? bg : accent}!important;color:${outline ? accent : contrast}!important;
  border:1px solid ${accent}!important;border-radius:${radii[button]}px!important;
  box-shadow:${button === "shadow" ? "0 6px 16px #0003" : "none"}!important;
}
${root} :is(a.ar-link,button) small {color:inherit!important}
</style>`;
  // Only replace the style in the reserved slot, never parse or rewrite the card.
  const index = /^\s*(?:<!doctype\s+html|<html[\s>])/i.test(html)
    ? (html.match(/^[\s\S]*?<body\b[^>]*>/i)?.[0].length ?? 0)
    : 0;
  const end = html.startsWith(marker, index)
    ? html.indexOf("</style>", index)
    : -1;
  return html.slice(0, index) + css + html.slice(end < 0 ? index : end + 8);
}
