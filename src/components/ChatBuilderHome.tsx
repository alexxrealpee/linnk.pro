"use client";

import { Redesign } from "./Redesign";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  RotateCcw,
  Smartphone,
  Trash2,
  UserCircle2,
  X,
  XCircle,
} from "lucide-react";
import { BrandLogo, BrandMark } from "@/components/BrandLogo";
import { HTML_STARTER_SNIPPETS } from "@/components/dashboard/HtmlTab";
import { GoogleIcon } from "@/components/GoogleIcon";
import { ProfileView } from "@/components/ProfileView";
import { signInWithGoogleFirebase } from "@/lib/firebase-client";
import type {
  ButtonStyle,
  CustomHtmlPosition,
  LinkRecord,
  PublicProfile,
  ThemeId,
} from "@/types";

type ChatStep =
  | "username"
  | "name"
  | "bio"
  | "avatar"
  | "background"
  | "links"
  | "ready"
  | "published";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  imagePreview?: string;
}

interface DraftLink {
  id: string;
  title: string;
  url: string;
  subtitle: string;
  icon: string;
}

interface OnboardingDraft {
  step: ChatStep;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  backgroundImageUrl: string;
  customHtml: string;
  customHtmlPosition: CustomHtmlPosition;
  themeId: ThemeId;
  buttonStyle: ButtonStyle;
  links: DraftLink[];
}

interface SessionSummary {
  username: string;
  displayName: string;
  email: string;
}

interface ChatBuilderHomeProps {
  sessionUser: SessionSummary | null;
  hasGooglePending: boolean;
  googleEnabled: boolean;
}

const DRAFT_STORAGE_KEY = "linnk_chat_draft_v1";

const INITIAL_DRAFT: OnboardingDraft = {
  step: "username",
  username: "",
  displayName: "",
  bio: "",
  avatarUrl: "",
  backgroundImageUrl: "",
  customHtml: "",
  customHtmlPosition: "full",
  themeId: "minimal",
  buttonStyle: "rounded",
  links: [],
};

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome-1",
    role: "assistant",
    text: "Hola. Crea tu página linnk.pro conversando aquí, con vista previa en tiempo real.\n\nPara empezar, ¿qué nombre quieres para tu enlace? (por ejemplo: camila o estudio-norte)",
  },
];

function makeId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function cleanHandleInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/(www\.)?linnk\.pro\//i, "")
    .replace(/^linnk\.pro\//i, "")
    .replace(/^@/, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9._-]/g, "")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 30);
}

function inferLinkMeta(url: string): { title: string; icon: string } {
  const lower = url.toLowerCase();
  if (lower.includes("wa.me") || lower.includes("whatsapp")) {
    return { title: "WhatsApp", icon: "💬" };
  }
  if (lower.includes("instagram.com")) {
    return { title: "Instagram", icon: "📸" };
  }
  if (lower.includes("tiktok.com")) {
    return { title: "TikTok", icon: "🎵" };
  }
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return { title: "YouTube", icon: "🎥" };
  }
  if (lower.includes("linkedin.com")) {
    return { title: "LinkedIn", icon: "💼" };
  }
  if (lower.includes("github.com")) {
    return { title: "GitHub", icon: "↗" };
  }
  if (lower.includes("x.com") || lower.includes("twitter.com")) {
    return { title: "X / Twitter", icon: "↗" };
  }
  if (lower.includes("spotify.com")) {
    return { title: "Spotify", icon: "🎵" };
  }
  if (lower.startsWith("mailto:")) {
    return { title: "Contacto por correo", icon: "💌" };
  }
  if (lower.startsWith("tel:")) {
    return { title: "Llamar", icon: "📞" };
  }
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return { title: host, icon: "↗" };
  } catch {
    return { title: "Enlace", icon: "↗" };
  }
}

function parseLinksFromMessage(input: string): DraftLink[] {
  const lines = input
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const parsed: DraftLink[] = [];

  for (const line of lines) {
    // Caso especial: número de WhatsApp escrito como "WhatsApp +57 300 123 4567"
    const waPhoneMatch = line.match(
      /^(?:mi\s+)?whatsapp\s*[:\-]?\s*(\+?[0-9][0-9\s\-()]{6,20})$/i
    );
    if (waPhoneMatch) {
      const digits = waPhoneMatch[1].replace(/[^0-9]/g, "");
      if (digits.length >= 8) {
        parsed.push({
          id: makeId(),
          title: "WhatsApp",
          url: `https://wa.me/${digits}`,
          subtitle: "",
          icon: "💬",
        });
        continue;
      }
    }

    // Buscar URL explícita o dominio en la línea
    const urlMatch = line.match(
      /(https?:\/\/[^\s]+|mailto:[^\s]+|tel:[^\s]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?)/i
    );
    if (!urlMatch) continue;

    const rawUrl = urlMatch[1].replace(/[.,;)]+$/, "");
    const normalizedUrl = /^(https?|mailto|tel):/i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;

    try {
      if (
        !normalizedUrl.startsWith("mailto:") &&
        !normalizedUrl.startsWith("tel:")
      ) {
        const u = new URL(normalizedUrl);
        if (!u.hostname.includes(".")) continue;
      }
    } catch {
      continue;
    }

    const labelCandidate = line
      .replace(urlMatch[0], "")
      .replace(/^[\s\-—:|•]+|[\s\-—:|•]+$/g, "")
      .trim();

    const inferred = inferLinkMeta(normalizedUrl);
    parsed.push({
      id: makeId(),
      title: (labelCandidate || inferred.title).slice(0, 80),
      url: normalizedUrl.slice(0, 500),
      subtitle: "",
      icon: inferred.icon,
    });
  }

  return parsed;
}

export function ChatBuilderHome({
  sessionUser,
  hasGooglePending,
  googleEnabled,
}: ChatBuilderHomeProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [draft, setDraft] = useState<OnboardingDraft>(INITIAL_DRAFT);
  const [studioMode, setStudioMode] = useState<"chat" | "html">(() =>
    searchParams.get("mode") === "html" ? "html" : "chat"
  );
  const [htmlUsernameCheck, setHtmlUsernameCheck] = useState<
    "idle" | "checking" | "available" | "unavailable"
  >("idle");
  const [htmlUsernameReason, setHtmlUsernameReason] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [showEmailAuth, setShowEmailAuth] = useState(!googleEnabled);
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishedUsername, setPublishedUsername] = useState<string | null>(
    null
  );
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const autoPublishAttemptedRef = useRef(false);

  const isAuthenticated = Boolean(sessionUser || hasGooglePending);

  // Enfocar automáticamente el input al entrar desde la landing
  useEffect(() => {
    if (studioMode === "chat") {
      chatInputRef.current?.focus();
    }
  }, [studioMode, hydrated]);

  // Verificador en vivo de username cuando el usuario está en modo Bloque HTML
  useEffect(() => {
    if (studioMode !== "html") return;
    const clean = cleanHandleInput(draft.username);
    if (!clean) {
      setHtmlUsernameCheck("idle");
      setHtmlUsernameReason("");
      return;
    }
    setHtmlUsernameCheck("checking");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/username/check?username=${encodeURIComponent(clean)}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (data.available) {
          setHtmlUsernameCheck("available");
          setHtmlUsernameReason("");
        } else {
          setHtmlUsernameCheck("unavailable");
          setHtmlUsernameReason(data.reason || "No disponible.");
        }
      } catch {
        if (!controller.signal.aborted) {
          setHtmlUsernameCheck("idle");
        }
      }
    }, 260);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [draft.username, studioMode]);

  // Cargar borrador persistido en localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          draft?: OnboardingDraft;
          messages?: ChatMessage[];
        };
        if (parsed.draft && parsed.draft.username !== undefined) {
          setDraft({
            ...INITIAL_DRAFT,
            ...parsed.draft,
          });
        }
        if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
          setMessages(parsed.messages);
        }
      }
    } catch {
      // Ignorar errores de almacenamiento local
    } finally {
      setHydrated(true);
    }
  }, []);

  // Guardar borrador cada vez que cambia
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ draft, messages: messages.slice(-24) })
      );
    } catch {
      // Ignorar cuota de localStorage si las imágenes son muy grandes
    }
  }, [draft, messages, hydrated]);

  // Auto-scroll del chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, publishing]);

  // Manejar errores de OAuth o auto-publicación al regresar de Google
  useEffect(() => {
    if (!hydrated) return;
    const oauthErr = searchParams.get("authError");
    if (oauthErr && !autoPublishAttemptedRef.current) {
      autoPublishAttemptedRef.current = true;
      setAuthModalOpen(true);
      if (oauthErr === "google_not_configured") {
        setShowEmailAuth(true);
        setAuthError(
          "Google OAuth aún no tiene GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET configurados en el servidor. Puedes continuar con tu correo abajo."
        );
      } else if (oauthErr !== "google_cancelled") {
        setAuthError("No se pudo completar el inicio de sesión con Google. Intenta de nuevo.");
      }
      return;
    }

    const shouldComplete = searchParams.get("completePublish") === "1";
    if (
      shouldComplete &&
      isAuthenticated &&
      !autoPublishAttemptedRef.current &&
      draft.username
    ) {
      autoPublishAttemptedRef.current = true;
      void executePublish(draft);
    }
  }, [hydrated, searchParams, isAuthenticated, draft]);

  function pushMessages(...items: Omit<ChatMessage, "id">[]) {
    setMessages((prev) => [
      ...prev,
      ...items.map((m) => ({ ...m, id: makeId() })),
    ]);
  }

  function handleResetDraft() {
    setDraft(INITIAL_DRAFT);
    setMessages(INITIAL_MESSAGES);
    setPublishedUsername(null);
    setInput("");
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignorar
    }
  }

  async function checkUsername(candidate: string): Promise<{
    available: boolean;
    clean: string;
    reason?: string;
  }> {
    const clean = cleanHandleInput(candidate);
    if (clean.length < 3) {
      return {
        available: false,
        clean,
        reason: "Debe tener al menos 3 letras o números.",
      };
    }
    const res = await fetch(
      `/api/username/check?username=${encodeURIComponent(clean)}`
    );
    const data = await res.json();
    return {
      available: Boolean(data.available),
      clean: data.username || clean,
      reason: data.reason,
    };
  }

  async function handleSendMessage(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy || publishing) return;

    setInput("");
    pushMessages({ role: "user", text });

    const lower = text.toLowerCase();

    if (
      lower === "html" ||
      lower === "bloque html" ||
      lower === "agregar html" ||
      lower === "mi propio html"
    ) {
      setStudioMode("html");
      pushMessages({
        role: "assistant",
        text: "Abrí el editor de Bloque HTML. Pega allí tu código HTML/CSS y verás el resultado en vivo.",
      });
      return;
    }

    // Comandos globales en cualquier paso después de tener username
    if (draft.username) {
      if (
        lower === "publicar" ||
        lower === "listo" ||
        lower === "terminar" ||
        lower === "listo para publicar"
      ) {
        setDraft((prev) => ({ ...prev, step: "ready" }));
        pushMessages({
          role: "assistant",
          text: `Tu página linnk.pro/${draft.username} está lista para salir al aire. Pulsa "Publicar mi linnk.pro" para continuar.`,
        });
        return;
      }

      if (lower === "tema oscuro" || lower === "fondo negro") {
        setDraft((prev) => ({
          ...prev,
          themeId: "obsidian",
          backgroundImageUrl: "",
        }));
        pushMessages({
          role: "assistant",
          text: "Listo, apliqué el fondo negro minimalista.",
        });
        return;
      }

      if (
        lower === "tema claro" ||
        lower === "fondo blanco" ||
        lower === "quitar fondo"
      ) {
        setDraft((prev) => ({
          ...prev,
          themeId: "minimal",
          backgroundImageUrl: "",
        }));
        pushMessages({
          role: "assistant",
          text: "Listo, apliqué el fondo blanco minimalista.",
        });
        return;
      }

      if (lower.startsWith("nombre:")) {
        const newName = text.slice(7).trim().slice(0, 60);
        if (newName) {
          setDraft((prev) => ({ ...prev, displayName: newName }));
          pushMessages({
            role: "assistant",
            text: `Nombre actualizado a "${newName}".`,
          });
          return;
        }
      }

      if (lower.startsWith("bio:")) {
        const newBio = text.slice(4).trim().slice(0, 200);
        setDraft((prev) => ({ ...prev, bio: newBio }));
        pushMessages({
          role: "assistant",
          text: "Biografía actualizada en tu vista previa.",
        });
        return;
      }
    }

    // Paso 1: Elegir URL / username
    if (draft.step === "username" || lower.startsWith("usuario:")) {
      const candidateRaw = lower.startsWith("usuario:")
        ? text.slice(8).trim()
        : text;
      setBusy(true);
      try {
        const check = await checkUsername(candidateRaw);
        if (!check.available) {
          pushMessages({
            role: "assistant",
            text: `${check.reason || "Ese nombre no está disponible."} Escribe otra opción para tu enlace linnk.pro/...`,
          });
          return;
        }

        const nextStep: ChatStep = draft.displayName ? draft.step : "name";
        setDraft((prev) => ({
          ...prev,
          username: check.clean,
          displayName: prev.displayName || check.clean,
          step: nextStep === "username" ? "name" : nextStep,
        }));

        if (!draft.displayName) {
          pushMessages({
            role: "assistant",
            text: `Disponible: linnk.pro/${check.clean}.\n\n¿Qué nombre o marca quieres mostrar en tu perfil?`,
          });
        } else {
          pushMessages({
            role: "assistant",
            text: `Tu dirección ahora es linnk.pro/${check.clean}.`,
          });
        }
      } catch {
        pushMessages({
          role: "assistant",
          text: "No pude verificar disponibilidad en este momento. Intenta de nuevo.",
        });
      } finally {
        setBusy(false);
      }
      return;
    }

    // Paso 2: Nombre visible (y bio opcional si viene con separador)
    if (draft.step === "name") {
      const parts = text.split(/\s*(?:—|--|\||\n)\s*/);
      const namePart = (parts[0] || text).trim().slice(0, 60);
      const bioPart = parts.slice(1).join(" ").trim().slice(0, 200);

      if (bioPart) {
        setDraft((prev) => ({
          ...prev,
          displayName: namePart,
          bio: bioPart,
          step: "avatar",
        }));
        pushMessages({
          role: "assistant",
          text: "Excelente. Ahora sube tu foto de perfil con el botón de abajo, o pulsa Omitir.",
        });
      } else {
        setDraft((prev) => ({
          ...prev,
          displayName: namePart,
          step: "bio",
        }));
        pushMessages({
          role: "assistant",
          text: `Hola, ${namePart}. Escribe una biografía corta (una línea sobre ti o tu marca), o pulsa Omitir.`,
        });
      }
      return;
    }

    // Paso 3: Biografía
    if (draft.step === "bio") {
      const bioText =
        lower === "omitir" || lower === "no" || lower === "saltar"
          ? ""
          : text.slice(0, 200);
      setDraft((prev) => ({
        ...prev,
        bio: bioText,
        step: "avatar",
      }));
      pushMessages({
        role: "assistant",
        text: "Perfecto. Sube tu foto de perfil con el botón de abajo, o pulsa Omitir.",
      });
      return;
    }

    // Paso 4: Avatar (si escribió texto en vez de subir archivo)
    if (draft.step === "avatar") {
      setDraft((prev) => ({ ...prev, step: "background" }));
      pushMessages({
        role: "assistant",
        text: "¿Quieres subir una foto de fondo para tu página, o prefieres un fondo sólido minimalista (blanco o negro)?",
      });
      return;
    }

    // Paso 5: Fondo (si escribió texto)
    if (draft.step === "background") {
      const wantsDark =
        lower.includes("negro") || lower.includes("oscuro");
      setDraft((prev) => ({
        ...prev,
        themeId: wantsDark ? "obsidian" : "minimal",
        step: "links",
      }));
      pushMessages({
        role: "assistant",
        text: "Ahora pega tus enlaces (Instagram, WhatsApp, YouTube, sitio web…). Puedes enviarlos uno por uno o varios juntos.",
      });
      return;
    }

    // Paso 6+: Agregar enlaces o comandos libres
    const detectedLinks = parseLinksFromMessage(text);
    if (detectedLinks.length > 0) {
      setDraft((prev) => {
        const existingUrls = new Set(
          prev.links.map((l) => l.url.toLowerCase())
        );
        const uniqueNew = detectedLinks.filter(
          (l) => !existingUrls.has(l.url.toLowerCase())
        );
        return {
          ...prev,
          links: [...prev.links, ...uniqueNew],
          step: prev.step === "links" ? "links" : prev.step,
        };
      });

      const names = detectedLinks.map((l) => l.title).join(", ");
      pushMessages({
        role: "assistant",
        text: `Agregué ${detectedLinks.length === 1 ? `"${names}"` : `${detectedLinks.length} enlaces (${names})`} a tu página. Puedes pegar otro enlace o pulsar "Listo para publicar".`,
      });
      return;
    }

    pushMessages({
      role: "assistant",
      text: "Pega una URL (por ejemplo instagram.com/tuusuario o https://wa.me/573001234567), sube una foto con los botones de abajo, o pulsa \"Listo para publicar\".",
    });
  }

  function handleSkipStep() {
    if (draft.step === "bio") {
      pushMessages(
        { role: "user", text: "Omitir biografía" },
        {
          role: "assistant",
          text: "Sube tu foto de perfil con el botón de abajo, o pulsa Omitir.",
        }
      );
      setDraft((prev) => ({ ...prev, step: "avatar" }));
    } else if (draft.step === "avatar") {
      pushMessages(
        { role: "user", text: "Omitir foto de perfil" },
        {
          role: "assistant",
          text: "¿Quieres subir una foto de fondo o usar un fondo sólido minimalista?",
        }
      );
      setDraft((prev) => ({ ...prev, step: "background" }));
    } else if (draft.step === "background") {
      pushMessages(
        { role: "user", text: "Usar fondo blanco minimalista" },
        {
          role: "assistant",
          text: "Ahora pega tus enlaces (Instagram, WhatsApp, YouTube, tienda, portafolio…). Cuando termines, pulsa \"Listo para publicar\".",
        }
      );
      setDraft((prev) => ({
        ...prev,
        themeId: "minimal",
        backgroundImageUrl: "",
        step: "links",
      }));
    } else if (draft.step === "links") {
      pushMessages(
        { role: "user", text: "Listo para publicar" },
        {
          role: "assistant",
          text: `Todo listo para linnk.pro/${draft.username}. Pulsa "Publicar mi linnk.pro" para continuar.`,
        }
      );
      setDraft((prev) => ({ ...prev, step: "ready" }));
    }
  }

  function handleChooseSolidBg(themeId: "minimal" | "obsidian") {
    const label = themeId === "obsidian" ? "Fondo negro" : "Fondo blanco";
    const movingFromBg = draft.step === "background";
    setDraft((prev) => ({
      ...prev,
      themeId,
      backgroundImageUrl: "",
      step: movingFromBg ? "links" : prev.step,
    }));
    pushMessages(
      { role: "user", text: label },
      {
        role: "assistant",
        text: movingFromBg
          ? `${label} aplicado. Ahora envíame tus enlaces (Instagram, WhatsApp, YouTube, web…) uno por uno o varios juntos.`
          : `${label} aplicado en tu vista previa.`,
      }
    );
  }

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

        const nextStep: ChatStep =
          draft.step === "avatar" ? "background" : draft.step;
        setDraft((prev) => ({
          ...prev,
          avatarUrl: dataUrl,
          step: nextStep,
        }));

        pushMessages(
          {
            role: "user",
            text: "Foto de perfil subida",
            imagePreview: dataUrl,
          },
          {
            role: "assistant",
            text:
              draft.step === "avatar"
                ? "Foto de perfil lista. ¿Quieres subir una imagen de fondo o prefieres un fondo sólido minimalista?"
                : "Foto de perfil actualizada en tu vista previa.",
          }
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleBackgroundUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);

        const movingFromBg = draft.step === "background";
        setDraft((prev) => ({
          ...prev,
          backgroundImageUrl: dataUrl,
          step: movingFromBg ? "links" : prev.step,
        }));

        pushMessages(
          {
            role: "user",
            text: "Foto de fondo subida",
            imagePreview: dataUrl,
          },
          {
            role: "assistant",
            text: movingFromBg
              ? "Imagen de fondo aplicada. Ahora pega tus enlaces (Instagram, WhatsApp, YouTube, web…) y cuando acabes pulsa \"Listo para publicar\"."
              : "Imagen de fondo actualizada en tu vista previa.",
          }
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveLink(linkId: string) {
    setDraft((prev) => ({
      ...prev,
      links: prev.links.filter((l) => l.id !== linkId),
    }));
  }

  function handleRequestPublish() {
    if (!draft.username) return;
    setAuthError(null);
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    void executePublish(draft);
  }

  async function executePublish(
    targetDraft: OnboardingDraft,
    registration?: { email: string; password: string }
  ) {
    if (sessionUser) {
      router.replace("/dashboard");
      return;
    }
    setPublishing(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/onboarding/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registration,
          username: targetDraft.username,
          displayName: targetDraft.displayName || targetDraft.username,
          bio: targetDraft.bio,
          avatarUrl: targetDraft.avatarUrl,
          backgroundImageUrl: targetDraft.backgroundImageUrl,
          customHtml: targetDraft.customHtml,
          customHtmlPosition: targetDraft.customHtmlPosition,
          themeId: targetDraft.themeId,
          buttonStyle: targetDraft.buttonStyle,
          links: targetDraft.links.map((l, idx) => ({
            title: l.title,
            url: l.url,
            subtitle: l.subtitle,
            icon: l.icon,
            featured: idx === 0,
          })),
        }),
      });

      const data = await res.json();
      if (data.existingProfile) {
        router.replace("/dashboard");
        return;
      }
      if (registration && !res.ok && data.field !== "username") {
        setAuthError(data.error || "Revisa los datos de registro.");
        return;
      }
      if (res.status === 401 && data.requireAuth) {
        setAuthModalOpen(true);
        setPublishing(false);
        return;
      }

      if (!res.ok) {
        if (data.field === "username") {
          setAuthModalOpen(false);
          setDraft((prev) => ({ ...prev, step: "username" }));
        }
        pushMessages({
          role: "assistant",
          text:
            data.error ||
            "No pudimos publicar tu página. Revisa los datos e intenta nuevamente.",
        });
        setPublishing(false);
        return;
      }

      const finalSlug = data.profile?.username || targetDraft.username;
      setAuthModalOpen(false);
      setPublishedUsername(finalSlug);
      setDraft((prev) => ({
        ...prev,
        username: finalSlug,
        step: "published",
      }));
      pushMessages({
        role: "assistant",
        text: `¡Listo! Tu página ya está publicada en linnk.pro/${finalSlug}. Puedes abrirla o entrar a tu Dashboard para editarla cuando quieras.`,
      });
      setStudioMode("chat");
      router.replace("/chat");
      router.refresh();
    } catch {
      pushMessages({
        role: "assistant",
        text: "Error de conexión al publicar. Intenta nuevamente.",
      });
    } finally {
      setPublishing(false);
    }
  }

  async function handleContinueWithGoogle() {
    setAuthError(null);
    setPublishing(true);
    try {
      const googleResult = await signInWithGoogleFirebase();
      if (!googleResult) {
        setPublishing(false);
        return;
      }

      const authRes = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken: googleResult.idToken,
          intent: "publish",
        }),
      });
      const authData = await authRes.json();
      if (!authRes.ok) {
        setAuthError(
          authData.error || "No pudimos verificar tu cuenta de Google."
        );
        setPublishing(false);
        return;
      }

      if (authData.status !== "pending_publish") {
        router.replace("/dashboard");
        return;
      }
      await executePublish(draft);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Error al iniciar sesión con Google."
      );
      setPublishing(false);
    }
  }

  async function handleEmailAuthAndPublish(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setPublishing(true);

    try {
      const payload = { email: authEmail, password: authPassword };
      if (authMode === "register") {
        await executePublish(draft, payload);
        return;
      }
      const authRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const authData = await authRes.json();
      if (!authRes.ok) {
        setAuthError(authData.error || "No pudimos autenticar tu cuenta.");
        setPublishing(false);
        return;
      }

      router.replace("/dashboard");
    } catch {
      setAuthError("Error de conexión. Intenta nuevamente.");
      setPublishing(false);
    }
  }

  async function handleCopyPublishedUrl(slug: string) {
    const url = `${window.location.origin}/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignorar
    }
  }

  // Construir objeto PublicProfile en vivo para ProfileView
  const previewLinks: LinkRecord[] = draft.links.map((l, idx) => ({
    id: l.id,
    userId: "draft",
    title: l.title,
    url: l.url,
    subtitle: l.subtitle,
    icon: l.icon,
    featured: idx === 0,
    active: true,
    order: idx,
    clicks: 0,
    createdAt: "",
    updatedAt: "",
  }));

  const livePreviewProfile: PublicProfile = {
    id: "draft",
    username: draft.username || "tu-nombre",
    displayName: draft.displayName || "Tu Nombre",
    bio:
      draft.bio ||
      (draft.username
        ? ""
        : "Tu biografía, foto y enlaces aparecerán aquí mientras conversas."),
    avatarUrl: draft.avatarUrl,
    avatarColor: "bg-zinc-950",
    backgroundImageUrl: draft.backgroundImageUrl,
    qrImageUrl: "",
    customHtml: draft.customHtml,
    customHtmlPosition: draft.customHtmlPosition,
    profileLayout: "minimal",
    themeId: draft.themeId,
    buttonStyle: draft.buttonStyle,
    verified: false,
    socials: [],
    profileViews: 0,
    links: previewLinks,
  };

  const canPublish = Boolean(draft.username) && !publishing && !sessionUser;

  if (sessionUser && !publishedUsername) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
        <BrandLogo size="sm" />
        <h1 className="text-2xl font-bold">Ya tienes un perfil en Linnk.Pro</h1>
        <p className="break-all">linnk.pro/{sessionUser.username}</p>
        <p className="text-sm text-zinc-600">Edita tu perfil desde el panel. El borrador del chat no reemplazará tus datos.</p>
        <Link href="/dashboard" className="rounded-xl bg-black px-6 py-3 text-white">Editar mi perfil</Link>
        <Link href={`/${sessionUser.username}`} className="underline">Ver mi página</Link>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      {/* Top Navbar Minimalista */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-1 px-2 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-1 sm:gap-3">
            <Link
              href="/"
              className="hidden min-[450px]:inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-950"
              aria-label="Volver a la portada"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Inicio</span>
            </Link>
            <Link href="/" aria-label="Inicio Linnk.Pro">
              <span className="hidden min-[376px]:inline-flex max-[450px]:[&_span]:text-sm max-[450px]:[&_span]:gap-1"><BrandLogo size="sm" /></span>
              <BrandMark size={20} className="min-[376px]:hidden" />
            </Link>
            {draft.username && (
              <span className="hidden max-w-44 truncate rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-600 lg:inline-block">
                linnk.pro/{draft.username}
              </span>
            )}
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(true)}
              className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-black px-2.5 text-xs font-semibold whitespace-nowrap text-white shadow-sm hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-transform motion-safe:active:scale-95 lg:hidden"
            >
              <Smartphone size={15} aria-hidden="true" className="shrink-0 motion-safe:animate-bounce motion-safe:[animation-iteration-count:2]" />
              Vista previa
            </button>

            {sessionUser ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-1.5 py-1.5 sm:px-3 text-xs font-medium text-zinc-800 transition hover:bg-zinc-50"
              >
                <LayoutDashboard size={14} />
                Dashboard
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-lg px-1.5 py-1.5 sm:px-3 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
              >
                Iniciar sesión
              </Link>
            )}

            {canPublish && draft.step !== "published" && (
              <button
                type="button"
                onClick={handleRequestPublish}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-2.5 py-1.5 sm:px-3.5 text-xs font-medium text-white transition hover:bg-zinc-800 cursor-pointer"
              >
                Publicar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="mx-auto grid min-h-[calc(100vh-3.5rem)] w-full max-w-7xl flex-1 lg:grid-cols-12">
        {/* Columna Izquierda: Estudio (Chat o Bloque HTML) */}
        <section className="flex flex-col border-zinc-200 lg:col-span-7 lg:border-r">
          {/* Subheader con selector de modo: Chat vs Bloque HTML */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3 sm:px-8">
            <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1">
              <button
                type="button"
                onClick={() => setStudioMode("chat")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  studioMode === "chat"
                    ? "bg-white text-zinc-950 shadow-2xs"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                <MessageSquare size={13} />
                Diseño por chat con IA
              </button>
              <button
                type="button"
                onClick={() => setStudioMode("html")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  studioMode === "html"
                    ? "bg-white text-zinc-950 shadow-2xs"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                <Code2 size={14} />
                HTML avanzado
              </button>
            </div>

            {(draft.username || draft.customHtml || messages.length > 1) && (
              <button
                type="button"
                onClick={handleResetDraft}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
                title="Empezar de nuevo"
              >
                <RotateCcw size={12} />
                Reiniciar
              </button>
            )}
          </div>

          {studioMode === "html" ? (
            <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
              <div className="mx-auto max-w-xl space-y-5">
                <div>
                  <h1 className="text-base font-semibold text-zinc-950">
                    Diseña con tu propio HTML a pantalla completa
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                    Tu código va dentro de un <code>&lt;div&gt;</code> que
                    abarca el 100% del diseño del dispositivo de borde a borde.
                  </p>
                </div>

                {/* Campo URL / Username si aún no lo definió o quiere ajustarlo */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-600">
                    Tu dirección URL *
                  </label>
                  <div className="flex items-center rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 focus-within:border-zinc-950 focus-within:bg-white">
                    <span className="select-none text-sm text-zinc-400">
                      linnk.pro/
                    </span>
                    <input
                      type="text"
                      value={draft.username}
                      onChange={(e) => {
                        const clean = cleanHandleInput(e.target.value);
                        setDraft((prev) => ({
                          ...prev,
                          username: clean,
                          displayName: prev.displayName || clean,
                        }));
                      }}
                      placeholder="tu-nombre"
                      maxLength={30}
                      className="w-full bg-transparent text-sm font-medium text-zinc-950 outline-none"
                    />
                    {htmlUsernameCheck === "checking" && (
                      <Loader2
                        size={15}
                        className="animate-spin text-zinc-400"
                      />
                    )}
                    {htmlUsernameCheck === "available" && (
                      <CheckCircle2 size={16} className="text-zinc-950" />
                    )}
                    {htmlUsernameCheck === "unavailable" && (
                      <XCircle size={16} className="text-rose-500" />
                    )}
                  </div>
                  {htmlUsernameCheck === "unavailable" &&
                    htmlUsernameReason && (
                      <p className="mt-1 text-xs text-rose-600">
                        {htmlUsernameReason}
                      </p>
                    )}
                </div>

                {/* Plantillas rápidas */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-600">
                      Estructura base <code>&lt;div&gt;</code>
                    </span>
                    {draft.customHtml.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, customHtml: "" }))
                        }
                        className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 size={12} />
                        Limpiar
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {HTML_STARTER_SNIPPETS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            customHtml: s.code,
                            customHtmlPosition: "full",
                          }))
                        }
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-950 hover:text-zinc-950 cursor-pointer"
                      >
                        +{s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Editor HTML */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-600">
                    Código HTML / CSS del dispositivo
                  </label>
                  <textarea
                    rows={14}
                    value={draft.customHtml}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        customHtml: e.target.value,
                        customHtmlPosition: "full",
                      }))
                    }
                    spellCheck={false}
                    placeholder={`<div style="width:100%;min-height:100vh;padding:32px 20px;background:#ffffff;color:#09090b;">\n  <!-- Pega aquí tu diseño HTML completo -->\n  <h1>Mi página personalizada</h1>\n</div>`}
                    className="w-full rounded-xl border border-zinc-300 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 outline-none focus:border-zinc-950"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setStudioMode("chat")}
                    className="rounded-xl border border-zinc-200 px-4 py-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 cursor-pointer"
                  >
                    ← Volver al Chat
                  </button>

                  <button
                    type="button"
                    disabled={
                      !draft.username ||
                      htmlUsernameCheck === "unavailable" ||
                      publishing
                    }
                    onClick={handleRequestPublish}
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
                  >
                    Publicar mi Linnk.Pro
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Historial de mensajes */}
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-xl space-y-5">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isUser && (
                      <span className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-950">
                        <BrandMark size={15} />
                      </span>
                    )}
                    <div
                      className={`max-w-[84%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? "bg-zinc-950 text-white"
                          : "border border-zinc-200 bg-zinc-50 text-zinc-900"
                      }`}
                    >
                      {msg.imagePreview && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={msg.imagePreview}
                          alt="Vista previa subida"
                          className="mb-2 h-20 w-20 rounded-xl border border-white/15 object-cover"
                        />
                      )}
                      <p className="whitespace-pre-line">{msg.text}</p>
                    </div>
                  </div>
                );
              })}

              {publishing && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
                    <Loader2 size={15} className="animate-spin" />
                    Publicando tu linnk.pro...
                  </div>
                </div>
              )}

              {/* Tarjeta de Enlaces actuales en el borrador */}
              {draft.links.length > 0 && draft.step !== "published" && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-500">
                      Enlaces agregados ({draft.links.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleRequestPublish}
                      className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 cursor-pointer"
                    >
                      Publicar mi linnk.pro
                      <ArrowUpRight size={13} />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {draft.links.map((link) => (
                      <span
                        key={link.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 py-1 pl-2.5 pr-1.5 text-xs text-zinc-800"
                      >
                        <span>{link.icon}</span>
                        <span className="max-w-[150px] truncate font-medium">
                          {link.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLink(link.id)}
                          className="rounded-full p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-800 cursor-pointer"
                          aria-label={`Quitar ${link.title}`}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Tarjeta de Listo para Publicar */}
              {draft.step === "ready" && (
                <div className="rounded-2xl border border-zinc-900 bg-zinc-950 p-5 text-white">
                  <div className="text-sm font-semibold">
                    linnk.pro/{draft.username} está listo
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    {isAuthenticated
                      ? "Publica tu página ahora y adminístrala desde tu Dashboard."
                      : "Inicia sesión con Google en el siguiente paso para publicar tu página y acceder a tu Dashboard."}
                  </p>
                  <button
                    type="button"
                    onClick={handleRequestPublish}
                    disabled={publishing}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100 cursor-pointer"
                  >
                    Publicar mi linnk.pro
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              )}

              {/* Tarjeta de Éxito tras Publicar */}
              {(draft.step === "published" || publishedUsername) && (
                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950 text-white">
                      <Check size={12} />
                    </span>
                    Página publicada en linnk.pro/
                    {publishedUsername || draft.username}
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-600">
                    Ya puedes compartir tu URL o entrar a tu Dashboard para
                    editar enlaces, apariencia, código QR y ver analíticas.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
                    >
                      <LayoutDashboard size={14} />
                      Ir a mi Dashboard
                    </Link>
                    <Link
                      href={`/${publishedUsername || draft.username}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-100"
                    >
                      Ver página
                      <ArrowUpRight size={14} />
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyPublishedUrl(
                          publishedUsername || draft.username
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 cursor-pointer"
                    >
                      {copiedUrl ? <Check size={13} /> : <Copy size={13} />}
                      {copiedUrl ? "Copiado" : "Copiar URL"}
                    </button>
                  </div>
                </div>
              )}

              {(draft.step === "ready" || draft.step === "published" || publishedUsername) && (
                sessionUser || publishedUsername ? (
                  <Redesign
                    profile={livePreviewProfile}
                    disabled={publishing}
                    published={Boolean(publishedUsername || draft.step === "published")}
                    onDesign={(style) => {
                      setDraft(prev => ({ ...prev, ...style }));
                      if (window.innerWidth < 1024) setMobilePreviewOpen(true);
                    }}
                  />
                ) : (
                  <p className="text-xs text-zinc-500">Al publicar con tu cuenta tendrás dos rediseños gratis con IA.</p>
                )
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Barra inferior de acciones contextuales + Input de chat */}
          <div className="sticky bottom-0 border-t border-zinc-200 bg-white px-4 py-3.5 sm:px-8">
            <div className="mx-auto max-w-xl">
              {/* Sugerencias rápidas según el paso actual */}
              <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                {draft.step === "bio" && (
                  <button
                    type="button"
                    onClick={handleSkipStep}
                    className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 cursor-pointer"
                  >
                    Omitir biografía
                  </button>
                )}

                {draft.step === "avatar" && (
                  <>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 cursor-pointer"
                    >
                      <UserCircle2 size={14} />
                      Subir foto de perfil
                    </button>
                    <button
                      type="button"
                      onClick={handleSkipStep}
                      className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 cursor-pointer"
                    >
                      Omitir
                    </button>
                  </>
                )}

                {draft.step === "background" && (
                  <>
                    <button
                      type="button"
                      onClick={() => bgInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 cursor-pointer"
                    >
                      <ImageIcon size={14} />
                      Subir foto de fondo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChooseSolidBg("minimal")}
                      className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-100 cursor-pointer"
                    >
                      Fondo blanco
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChooseSolidBg("obsidian")}
                      className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-100 cursor-pointer"
                    >
                      Fondo negro
                    </button>
                  </>
                )}

                {draft.step === "links" && (
                  <button
                    type="button"
                    onClick={handleSkipStep}
                    className="rounded-full bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 cursor-pointer"
                  >
                    Listo para publicar
                  </button>
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSendMessage}
                className="flex items-end gap-2 rounded-2xl border border-zinc-300 bg-white p-2 transition focus-within:border-zinc-950"
              >
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBackgroundUpload}
                  className="hidden"
                />

                {draft.username && (
                  <div className="flex items-center gap-1 pb-0.5 pl-1">
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                      title="Subir o cambiar foto de perfil"
                    >
                      <UserCircle2 size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => bgInputRef.current?.click()}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                      title="Subir o cambiar foto de fondo"
                    >
                      <ImageIcon size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudioMode("html")}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                      title="Agregar o editar bloque HTML propio"
                    >
                      <Code2 size={18} />
                    </button>
                  </div>
                )}

                <textarea
                  ref={chatInputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendMessage();
                    }
                  }}
                  placeholder={
                    draft.step === "username"
                      ? "Escribe tu usuario para linnk.pro/..."
                      : draft.step === "name"
                        ? "Escribe tu nombre o marca..."
                        : draft.step === "bio"
                          ? "Escribe una biografía breve..."
                          : "Pega un enlace (ej. instagram.com/tuusuario) o escribe un mensaje..."
                  }
                  className="max-h-28 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-zinc-950 outline-none placeholder:text-zinc-400"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || busy || publishing}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white transition hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                  aria-label="Enviar mensaje"
                >
                  {busy ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <ArrowUp size={16} />
                  )}
                </button>
              </form>
            </div>
          </div>
          </>
          )}
        </section>

        {/* Columna Derecha: Vista Previa en Vivo Minimalista */}
        <aside className="hidden bg-zinc-50 lg:col-span-5 lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-8">
          <div className="sticky top-20 flex flex-col items-center">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-zinc-500">
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-950" />
              Vista previa · linnk.pro/{draft.username || "tu-nombre"}
            </div>

            <div className="h-[600px] w-[304px] overflow-hidden rounded-[2.6rem] border-[8px] border-zinc-950 bg-zinc-950 shadow-sm">
              <div className="mx-auto mt-2 mb-1 h-3.5 w-20 rounded-full bg-zinc-900" />
              <div className="preview-scroll h-[562px] overflow-y-auto rounded-[2rem] bg-white">
                <ProfileView
                  profile={livePreviewProfile}
                  mode="preview"
                  forceHtmlCanvas={studioMode === "html"}
                />
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Modal Vista Previa en Móvil */}
      {mobilePreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 lg:hidden">
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-zinc-950 cursor-pointer"
            >
              <X size={14} />
              Cerrar vista previa
            </button>
            <div className="h-[78vh] max-h-[620px] w-[304px] overflow-hidden rounded-[2.5rem] border-[8px] border-zinc-950 bg-zinc-950">
              <div className="preview-scroll h-full overflow-y-auto rounded-[1.9rem] bg-white">
                <ProfileView
                  profile={livePreviewProfile}
                  mode="preview"
                  forceHtmlCanvas={studioMode === "html"}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Minimalista de Login con Google antes de Publicar */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => !publishing && setAuthModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold text-zinc-950">
                  Publicar linnk.pro/{draft.username}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  Inicia sesión para publicar tu página y poder editarla cuando
                  quieras desde tu Dashboard.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={handleContinueWithGoogle}
                disabled={publishing}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-60 cursor-pointer"
              >
                {publishing ? (
                  <Loader2 size={17} className="animate-spin text-zinc-500" />
                ) : (
                  <GoogleIcon size={18} />
                )}
                {publishing ? "Conectando y publicando..." : "Continuar con Google"}
              </button>

              {!showEmailAuth ? (
                <button
                  type="button"
                  onClick={() => setShowEmailAuth(true)}
                  className="block w-full pt-1 text-center text-xs text-zinc-400 transition hover:text-zinc-700 cursor-pointer"
                >
                  O continuar con correo electrónico
                </button>
              ) : (
                <form
                  onSubmit={handleEmailAuthAndPublish}
                  className="space-y-2.5 border-t border-zinc-100 pt-3"
                >
                  <div className="flex gap-1 rounded-lg bg-zinc-100 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setAuthMode("register")}
                      className={`flex-1 rounded-md py-1 font-medium cursor-pointer ${
                        authMode === "register"
                          ? "bg-white text-zinc-950 shadow-2xs"
                          : "text-zinc-500"
                      }`}
                    >
                      Crear cuenta
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode("login")}
                      className={`flex-1 rounded-md py-1 font-medium cursor-pointer ${
                        authMode === "login"
                          ? "bg-white text-zinc-950 shadow-2xs"
                          : "text-zinc-500"
                      }`}
                    >
                      Ya tengo cuenta
                    </button>
                  </div>

                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs text-zinc-950 outline-none focus:border-zinc-950"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Contraseña (mín. 6 caracteres)"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs text-zinc-950 outline-none focus:border-zinc-950"
                  />

                  <button
                    type="submit"
                    disabled={publishing}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
                  >
                    {publishing && (
                      <Loader2 size={14} className="animate-spin" />
                    )}
                    {authMode === "register"
                      ? "Crear cuenta y publicar"
                      : "Iniciar sesión e ir al panel"}
                  </button>
                </form>
              )}

              {authError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {authError}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
