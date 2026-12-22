"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Loader2,
  MousePointerClick,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { LINK_EMOJI_PRESETS } from "@/lib/themes";
import type { LinkRecord } from "@/types";

interface LinksTabProps {
  links: LinkRecord[];
  onLinksChange: (links: LinkRecord[]) => void;
  onNotify: (msg: string) => void;
}

export function LinksTab({ links, onLinksChange, onNotify }: LinksTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [icon, setIcon] = useState("🔗");
  const [featured, setFeatured] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editSubtitle, setEditSubtitle] = useState("");
  const [editIcon, setEditIcon] = useState("🔗");
  const [editFeatured, setEditFeatured] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleCreateLink(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          url,
          subtitle,
          icon,
          featured,
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "No pudimos agregar el enlace.");
        setCreating(false);
        return;
      }

      onLinksChange([...links, data.link]);
      setTitle("");
      setUrl("");
      setSubtitle("");
      setIcon("🔗");
      setFeatured(false);
      setShowAddForm(false);
      onNotify("Enlace agregado");
    } catch {
      setFormError("Error de conexión al guardar.");
    } finally {
      setCreating(false);
    }
  }

  function startEditing(link: LinkRecord) {
    setActionError(null);
    setEditError(null);
    setConfirmDeleteId(null);
    setEditingId(link.id);
    setEditTitle(link.title);
    setEditUrl(link.url);
    setEditSubtitle(link.subtitle);
    setEditIcon(link.icon || "🔗");
    setEditFeatured(link.featured);
  }

  async function handleSaveEdit(linkId: string) {
    setEditError(null);
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/links/${linkId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          url: editUrl,
          subtitle: editSubtitle,
          icon: editIcon,
          featured: editFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "No pudimos actualizar el enlace.");
        return;
      }
      if (data.link) {
        onLinksChange(links.map((l) => (l.id === linkId ? data.link : l)));
        setEditingId(null);
        onNotify("Enlace actualizado");
      }
    } catch {
      setEditError("Error de conexión al guardar.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleToggleActive(link: LinkRecord) {
    setActionError(null);
    const previous = links;
    const nextActive = !link.active;
    onLinksChange(
      links.map((l) => (l.id === link.id ? { ...l, active: nextActive } : l))
    );
    try {
      const res = await fetch(`/api/links/${link.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextActive }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        onLinksChange(previous);
        setActionError(data.error || "No pudimos actualizar la visibilidad.");
      } else {
        onNotify(nextActive ? "Enlace visible" : "Enlace oculto");
      }
    } catch {
      onLinksChange(previous);
      setActionError("Error de conexión al actualizar el enlace.");
    }
  }

  async function handleDelete(linkId: string) {
    setActionError(null);
    setConfirmDeleteId(null);
    const previous = links;
    onLinksChange(links.filter((l) => l.id !== linkId));
    try {
      const res = await fetch(`/api/links/${linkId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        onLinksChange(previous);
        setActionError(data.error || "No pudimos eliminar el enlace.");
      } else {
        onNotify("Enlace eliminado");
      }
    } catch {
      onLinksChange(previous);
      setActionError("Error de conexión al eliminar el enlace.");
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= links.length) return;

    setActionError(null);
    const previous = links;
    const reordered = [...links];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const normalized = reordered.map((item, idx) => ({ ...item, order: idx }));

    onLinksChange(normalized);

    try {
      const res = await fetch("/api/links/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: normalized.map((l) => l.id) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        onLinksChange(previous);
        setActionError(data.error || "No pudimos guardar el nuevo orden.");
      }
    } catch {
      onLinksChange(previous);
      setActionError("Error de conexión al reordenar los enlaces.");
    }
  }

  return (
    <div className="space-y-5">
      {actionError && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="rounded p-0.5 hover:bg-rose-100 cursor-pointer"
            aria-label="Cerrar error"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Botón o formulario para agregar enlace */}
      {!showAddForm ? (
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-5 py-3.5 text-sm font-medium text-white transition hover:bg-zinc-800 cursor-pointer"
        >
          <Plus size={18} />
          Agregar nuevo enlace
        </button>
      ) : (
        <form
          onSubmit={handleCreateLink}
          className="rounded-2xl border border-zinc-300 bg-white p-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Nuevo enlace</h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              aria-label="Cerrar formulario"
            >
              <X size={16} />
            </button>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Título del botón *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Mi tienda online"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-base outline-none focus:border-zinc-950 sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                URL destino *
              </label>
              <input
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://mitienda.com"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-base outline-none focus:border-zinc-950 sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Subtítulo (opcional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Breve descripción debajo del título"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-base outline-none focus:border-zinc-950 sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                Ícono / Emoji
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {LINK_EMOJI_PRESETS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setIcon(emoji)}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border text-base transition cursor-pointer ${
                      icon === emoji
                        ? "border-zinc-950 bg-zinc-100"
                        : "border-zinc-200 bg-zinc-50 hover:bg-zinc-100"
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-1 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950"
              />
              <span className="inline-flex items-center gap-1 font-medium">
                <Sparkles size={14} className="text-zinc-700" />
                Destacar este enlace con estilo principal
              </span>
            </label>

            {formError && (
              <p className="text-xs font-medium text-rose-600">{formError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 sm:flex-none cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 sm:flex-none cursor-pointer"
              >
                {creating && <Loader2 size={14} className="animate-spin" />}
                Guardar enlace
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Lista de enlaces */}
      {links.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-700">
            Todavía no tienes enlaces
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Haz clic en &ldquo;Agregar nuevo enlace&rdquo; para publicar tu primer botón.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {links.map((link, index) => {
            const isEditing = editingId === link.id;
            return (
              <div
                key={link.id}
                className={`rounded-2xl border bg-white p-4 shadow-sm transition ${
                  link.active
                    ? "border-slate-200"
                    : "border-slate-200/70 opacity-65"
                }`}
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Título
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-base outline-none focus:border-zinc-950 sm:text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          URL
                        </label>
                        <input
                          type="text"
                          maxLength={500}
                          value={editUrl}
                          onChange={(e) => setEditUrl(e.target.value)}
                          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-base outline-none focus:border-zinc-950 sm:text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Subtítulo
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={editSubtitle}
                        onChange={(e) => setEditSubtitle(e.target.value)}
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-base outline-none focus:border-zinc-950 sm:text-sm"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {LINK_EMOJI_PRESETS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setEditIcon(emoji)}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border text-sm cursor-pointer ${
                            editIcon === emoji
                              ? "border-zinc-950 bg-zinc-100"
                              : "border-zinc-200 bg-zinc-50"
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    {editError && (
                      <p className="text-xs font-medium text-rose-600">
                        {editError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editFeatured}
                          onChange={(e) => setEditFeatured(e.target.checked)}
                          className="h-4 w-4 rounded border-zinc-300 text-zinc-950"
                        />
                        Enlace destacado
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditError(null);
                          }}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => handleSaveEdit(link.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer"
                        >
                          {savingEdit ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Check size={13} />
                          )}
                          Guardar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    {/* Controles de orden */}
                    <div className="flex flex-col gap-1 pt-0.5">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMove(index, -1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-100 bg-zinc-50 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-25 sm:h-7 sm:w-7 sm:border-0 sm:bg-transparent cursor-pointer"
                        aria-label="Subir enlace"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={index === links.length - 1}
                        onClick={() => handleMove(index, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-100 bg-zinc-50 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-25 sm:h-7 sm:w-7 sm:border-0 sm:bg-transparent cursor-pointer"
                        aria-label="Bajar enlace"
                      >
                        <ArrowDown size={14} />
                      </button>
                    </div>

                    {/* Contenido */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{link.icon || "🔗"}</span>
                        <span className="truncate text-sm font-bold text-slate-900">
                          {link.title}
                        </span>
                        {link.featured && (
                          <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                            Destacado
                          </span>
                        )}
                      </div>
                      {link.subtitle && (
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {link.subtitle}
                        </p>
                      )}
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs text-zinc-400 hover:text-zinc-900"
                      >
                        <span className="truncate">{link.url}</span>
                        <ExternalLink size={11} className="shrink-0" />
                      </a>

                      <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                          <MousePointerClick size={12} />
                          {link.clicks} clics
                        </span>
                      </div>
                    </div>

                    {/* Acciones */}
                    <div className="flex flex-col items-end gap-2">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={link.active}
                        onClick={() => handleToggleActive(link)}
                        className={`relative inline-flex h-6 w-10 items-center rounded-full transition cursor-pointer ${
                          link.active ? "bg-zinc-950" : "bg-zinc-300"
                        }`}
                        title={link.active ? "Ocultar enlace" : "Mostrar enlace"}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                            link.active ? "translate-x-5" : "translate-x-1"
                          }`}
                        />
                      </button>

                      <div className="flex items-center gap-1">
                        {confirmDeleteId === link.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDelete(link.id)}
                              className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 cursor-pointer"
                            >
                              Eliminar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
                            >
                              No
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditing(link)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                              title="Editar enlace"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(link.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              title="Eliminar enlace"
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
