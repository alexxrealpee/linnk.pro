"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Image as ImageIcon, Loader2, Save, Trash2, Upload } from "lucide-react";
import { SocialIcon } from "@/components/SocialIcon";
import {
  AVATAR_GRADIENTS,
  BUTTON_STYLES,
  resolveAvatarColorClass,
  SOCIAL_PLATFORMS,
  THEME_LIST,
} from "@/lib/themes";
import type {
  ButtonStyle,
  DashboardProfile,
  ProfileLayout,
  SocialPlatform,
  ThemeId,
} from "@/types";

interface AppearanceTabProps {
  profile: DashboardProfile;
  previewProfile: DashboardProfile;
  onProfileChange: (profile: DashboardProfile) => void;
  onPreviewPatch: (patch: Partial<DashboardProfile>) => void;
  onClearPreviewKeys: (keys: (keyof DashboardProfile)[]) => void;
  onNotify: (msg: string) => void;
}

export function AppearanceTab({
  profile,
  previewProfile,
  onProfileChange,
  onPreviewPatch,
  onClearPreviewKeys,
  onNotify,
}: AppearanceTabProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [backgroundImageUrl, setBackgroundImageUrl] = useState(
    profile.backgroundImageUrl || ""
  );

  const [socialMap, setSocialMap] = useState<Record<SocialPlatform, string>>(
    () => {
      const map = {} as Record<SocialPlatform, string>;
      for (const item of SOCIAL_PLATFORMS) {
        map[item.id] =
          profile.socials.find((s) => s.platform === item.id)?.url || "";
      }
      return map;
    }
  );

  async function savePatch(
    patch: Partial<{
      username: string;
      displayName: string;
      bio: string;
      avatarUrl: string;
      avatarColor: string;
      backgroundImageUrl: string;
      qrImageUrl: string;
      profileLayout: ProfileLayout;
      themeId: ThemeId;
      buttonStyle: ButtonStyle;
      socials: { platform: SocialPlatform; url: string }[];
    }>,
    toastMsg = "Cambios guardados",
    clearKeys?: (keyof DashboardProfile)[]
  ): Promise<boolean> {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No pudimos guardar los cambios.");
        return false;
      }
      if (data.profile) {
        onProfileChange(data.profile);
        if (patch.username !== undefined) {
          setUsername(data.profile.username);
        }
        if (patch.displayName !== undefined) {
          setDisplayName(data.profile.displayName);
        }
        if (patch.bio !== undefined) {
          setBio(data.profile.bio);
        }
        if (patch.avatarUrl !== undefined) {
          setAvatarUrl(data.profile.avatarUrl);
        }
        if (patch.backgroundImageUrl !== undefined) {
          setBackgroundImageUrl(data.profile.backgroundImageUrl || "");
        }
        if (clearKeys && clearKeys.length > 0) {
          onClearPreviewKeys(clearKeys);
        }
        onNotify(toastMsg);
        return true;
      }
      return false;
    } catch {
      setError("Error de conexión al guardar.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function handleAvatarFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Por favor selecciona una imagen válida (JPG, PNG, WebP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        const previousAvatar = avatarUrl;
        setAvatarUrl(dataUrl);
        onPreviewPatch({ avatarUrl: dataUrl });
        const ok = await savePatch(
          { avatarUrl: dataUrl },
          "Foto de perfil actualizada",
          ["avatarUrl"]
        );
        if (!ok) {
          setAvatarUrl(previousAvatar);
          onClearPreviewKeys(["avatarUrl"]);
        }
      };
      img.onerror = () => {
        setError("No pudimos procesar la imagen seleccionada.");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleBackgroundFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Por favor selecciona una imagen válida (JPG, PNG, WebP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const maxDim = 1080;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        const previousBg = backgroundImageUrl;
        setBackgroundImageUrl(dataUrl);
        onPreviewPatch({ backgroundImageUrl: dataUrl });
        const ok = await savePatch(
          { backgroundImageUrl: dataUrl },
          "Imagen de fondo actualizada",
          ["backgroundImageUrl"]
        );
        if (!ok) {
          setBackgroundImageUrl(previousBg);
          onClearPreviewKeys(["backgroundImageUrl"]);
        }
      };
      img.onerror = () => {
        setError("No pudimos procesar la imagen de fondo seleccionada.");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleSaveProfileInfo(e: React.FormEvent) {
    e.preventDefault();
    savePatch(
      {
        username,
        displayName,
        bio,
        avatarUrl,
      },
      "Perfil guardado",
      ["username", "displayName", "bio", "avatarUrl"]
    );
  }

  async function handleSaveSocials(e: React.FormEvent) {
    e.preventDefault();
    const socials = SOCIAL_PLATFORMS.map((p) => ({
      platform: p.id,
      url: socialMap[p.id]?.trim() || "",
    })).filter((s) => s.url.length > 0);

    onPreviewPatch({ socials });
    const ok = await savePatch({ socials }, "Redes sociales guardadas", [
      "socials",
    ]);
    if (!ok) {
      onClearPreviewKeys(["socials"]);
    }
  }

  async function handleDeleteAccount() {
    setError(null);
    setDeletingAccount(true);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "No pudimos eliminar el perfil.");
        setDeletingAccount(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Error de conexión al eliminar el perfil.");
      setDeletingAccount(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Perfil y URL */}
      <form
        onSubmit={handleSaveProfileInfo}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h3 className="text-sm font-bold text-slate-900">Perfil y URL</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Configura cómo te verán las personas al abrir tu enlace.
        </p>

        {/* Avatar uploader */}
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full ${resolveAvatarColorClass(
              previewProfile.avatarColor
            )} text-lg font-semibold text-white ring-1 ring-black/10`}
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>
                {(displayName || "LP").slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 cursor-pointer">
              <Upload size={14} />
              Subir foto
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarFileUpload}
                className="hidden"
              />
            </label>
            {avatarUrl && (
              <button
                type="button"
                onClick={async () => {
                  const prevAvatar = avatarUrl;
                  setAvatarUrl("");
                  onPreviewPatch({ avatarUrl: "" });
                  const ok = await savePatch(
                    { avatarUrl: "" },
                    "Foto eliminada",
                    ["avatarUrl"]
                  );
                  if (!ok) {
                    setAvatarUrl(prevAvatar);
                    onClearPreviewKeys(["avatarUrl"]);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 size={13} />
                Quitar
              </button>
            )}
          </div>
        </div>

        {/* Color de avatar degradado (si no hay foto) */}
        <div className="mt-4">
          <span className="mb-1.5 block text-xs font-semibold text-slate-600">
            Color de avatar (cuando no usas foto)
          </span>
          <div className="flex flex-wrap gap-2">
            {AVATAR_GRADIENTS.map((grad) => {
              const selected =
                resolveAvatarColorClass(previewProfile.avatarColor) ===
                grad.className;
              return (
                <button
                  key={grad.id}
                  type="button"
                  onClick={async () => {
                    onPreviewPatch({ avatarColor: grad.className });
                    const ok = await savePatch(
                      { avatarColor: grad.className },
                      "Color actualizado",
                      ["avatarColor"]
                    );
                    if (!ok) {
                      onClearPreviewKeys(["avatarColor"]);
                    }
                  }}
                  title={grad.label}
                  style={{ backgroundColor: grad.hex }}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border border-black/10 text-white transition cursor-pointer ${
                    selected ? "ring-2 ring-zinc-950 ring-offset-2" : ""
                  }`}
                >
                  {selected && (
                    <Check
                      size={14}
                      className={grad.id === "sand" ? "text-zinc-900" : "text-white"}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Tu dirección URL
            </label>
            <div className="flex items-center rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 focus-within:border-zinc-950 focus-within:bg-white">
              <span className="select-none text-sm font-medium text-slate-400">
                linnk.pro/
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  const val = e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9._-]/g, "");
                  setUsername(val);
                  onPreviewPatch({ username: val });
                }}
                maxLength={30}
                className="w-full bg-transparent text-base font-semibold text-slate-900 outline-none sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Nombre visible o marca
            </label>
            <input
              type="text"
              value={displayName}
              maxLength={60}
              onChange={(e) => {
                setDisplayName(e.target.value);
                onPreviewPatch({ displayName: e.target.value });
              }}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-base outline-none focus:border-zinc-950 sm:text-sm"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">
                Biografía
              </label>
              <span className="text-[11px] text-slate-400">
                {bio.length}/200
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={200}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                onPreviewPatch({ bio: e.target.value });
              }}
              placeholder="Cuéntale al mundo quién eres o qué ofreces..."
              className="w-full resize-none rounded-xl border border-zinc-200 px-3.5 py-2.5 text-base outline-none focus:border-zinc-950 sm:text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-3 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 sm:w-auto sm:py-2.5 cursor-pointer"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              Guardar perfil
            </button>
          </div>
        </div>
      </form>

      {/* Selector de temas y diseño de plantilla */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 border-b border-zinc-100 pb-5">
          <h3 className="text-sm font-bold text-zinc-950">Diseño del perfil</h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Elige entre el diseño minimalista o el diseño cristal clásico con
            botones translúcidos y QR en rombo.
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {(
              [
                {
                  id: "minimal",
                  label: "Minimalista (B&N)",
                  desc: "Limpio, editorial y sin efectos translúcidos.",
                },
                {
                  id: "showcase",
                  label: "Cristal Clásico",
                  desc: "Píldoras translúcidas, barra social, estrellas y QR en rombo.",
                },
              ] as const
            ).map((layout) => {
              const active =
                (previewProfile.profileLayout || "minimal") === layout.id;
              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={async () => {
                    onPreviewPatch({ profileLayout: layout.id });
                    const ok = await savePatch(
                      { profileLayout: layout.id },
                      `Diseño: ${layout.label}`,
                      ["profileLayout"]
                    );
                    if (!ok) {
                      onClearPreviewKeys(["profileLayout"]);
                    }
                  }}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    active
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-800 hover:bg-zinc-100"
                  }`}
                >
                  <div className="text-xs font-semibold">{layout.label}</div>
                  <div
                    className={`mt-0.5 text-[11px] ${
                      active ? "text-zinc-300" : "text-zinc-500"
                    }`}
                  >
                    {layout.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <h3 className="text-sm font-bold text-slate-900">Tema visual</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Elige una paleta profesional con vista previa instantánea.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THEME_LIST.map((theme) => {
            const active = previewProfile.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={async () => {
                  onPreviewPatch({ themeId: theme.id });
                  const ok = await savePatch(
                    { themeId: theme.id },
                    `Tema ${theme.name} aplicado`,
                    ["themeId"]
                  );
                  if (!ok) {
                    onClearPreviewKeys(["themeId"]);
                  }
                }}
                className={`group rounded-2xl border p-2 text-left transition cursor-pointer ${
                  active
                    ? "border-zinc-950 bg-zinc-50 ring-1 ring-zinc-950"
                    : "border-zinc-200 hover:border-zinc-300"
                }`}
              >
                <div
                  className="flex h-16 flex-col items-center justify-center gap-1.5 rounded-xl border border-black/5 p-2"
                  style={{ backgroundColor: theme.previewBg }}
                >
                  <div
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: theme.previewDot }}
                  />
                  <div
                    className="h-1.5 w-14 rounded-full"
                    style={{ backgroundColor: theme.previewCard }}
                  />
                  <div
                    className="h-1.5 w-10 rounded-full opacity-75"
                    style={{ backgroundColor: theme.previewCard }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between px-0.5">
                  <span className="text-xs font-semibold text-zinc-900">
                    {theme.name}
                  </span>
                  {active && <Check size={14} className="text-zinc-950" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Imagen de fondo personalizada */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Imagen de fondo personalizada
          </h4>
          <p className="mt-0.5 text-xs text-slate-500">
            Opcional. Se superpone al fondo del tema en tu página pública.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              {backgroundImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={backgroundImageUrl}
                  alt="Fondo actual"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImageIcon size={20} className="text-slate-400" />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 cursor-pointer">
                <Upload size={14} />
                {backgroundImageUrl ? "Cambiar fondo" : "Subir imagen de fondo"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleBackgroundFileUpload}
                  className="hidden"
                />
              </label>

              {backgroundImageUrl && (
                <button
                  type="button"
                  onClick={async () => {
                    const prevBg = backgroundImageUrl;
                    setBackgroundImageUrl("");
                    onPreviewPatch({ backgroundImageUrl: "" });
                    const ok = await savePatch(
                      { backgroundImageUrl: "" },
                      "Imagen de fondo eliminada",
                      ["backgroundImageUrl"]
                    );
                    if (!ok) {
                      setBackgroundImageUrl(prevBg);
                      onClearPreviewKeys(["backgroundImageUrl"]);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 size={13} />
                  Quitar fondo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Estilo de botones */}
        <div className="mt-6">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Estilo de botones
          </h4>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {BUTTON_STYLES.map((style) => {
              const active = previewProfile.buttonStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={async () => {
                    onPreviewPatch({ buttonStyle: style.id });
                    const ok = await savePatch(
                      { buttonStyle: style.id },
                      `Botones: ${style.label}`,
                      ["buttonStyle"]
                    );
                    if (!ok) {
                      onClearPreviewKeys(["buttonStyle"]);
                    }
                  }}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "border-slate-950 bg-slate-950 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {style.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Redes sociales */}
      <form
        onSubmit={handleSaveSocials}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h3 className="text-sm font-bold text-slate-900">
          Íconos de redes sociales
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Agrega tus perfiles y aparecerán como accesos rápidos debajo de tu bio.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {SOCIAL_PLATFORMS.map((platform) => (
            <div key={platform.id}>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <SocialIcon platform={platform.id} size={13} />
                {platform.label}
              </label>
              <input
                type="text"
                value={socialMap[platform.id]}
                onChange={(e) =>
                  setSocialMap((prev) => ({
                    ...prev,
                    [platform.id]: e.target.value,
                  }))
                }
                placeholder={platform.placeholder}
                className="w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-base outline-none focus:border-zinc-950 sm:py-2 sm:text-xs"
              />
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-3 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 sm:w-auto sm:py-2.5 cursor-pointer"
          >
            {saving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Guardar redes
          </button>
        </div>
      </form>

      {/* Eliminar perfil y liberar URL */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">
              Eliminar perfil y liberar URL
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Borra permanentemente este perfil y deja libre{" "}
              <strong>linnk.pro/{profile.username}</strong> para crearlo de nuevo.
            </p>
          </div>

          {!confirmDeleteAccount ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteAccount(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3.5 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 size={13} />
              Eliminar perfil
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {deletingAccount && (
                  <Loader2 size={13} className="animate-spin" />
                )}
                Confirmar eliminación
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setConfirmDeleteAccount(false)}
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
