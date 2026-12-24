"use client";

import { PaymentReview } from "./Redesign";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  Link2,
  Loader2,
  Lock,
  MousePointerClick,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { signInWithGoogleFirebase } from "@/lib/firebase-client";
import { resolveAvatarColorClass } from "@/lib/themes";
import type { AdminUserSummary } from "@/types";

type FilterType = "all" | "registered" | "migrated" | "html";
type SortType = "newest" | "views" | "clicks" | "az";

const PAGE_SIZE = 40;

export function AdminLoginGate({
  currentEmail,
}: {
  currentEmail?: string | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleAdminLogin() {
    setError(null);
    setLoading(true);
    try {
      const googleRes = await signInWithGoogleFirebase();
      if (!googleRes) {
        setLoading(false);
        return;
      }

      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: googleRes.idToken }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok) {
        setError(
          data.error ||
            "Acceso denegado. Esta cuenta no tiene permisos de administrador."
        );
        setLoading(false);
        return;
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo verificar el acceso con Google."
      );
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 text-zinc-950">
      <Link href="/" className="mb-7">
        <BrandLogo size="md" />
      </Link>

      <div className="w-full max-w-sm rounded-3xl border border-zinc-200 bg-white p-7 text-center shadow-2xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-950 text-white">
          <Lock size={19} />
        </div>

        <h1 className="mt-4 text-lg font-bold tracking-tight text-zinc-950">
          Panel de Administración
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
          Acceso privado restringido exclusivamente a la cuenta administradora
          autorizada de <strong>Linnk.Pro</strong>.
        </p>

        {currentEmail && (
          <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
            Sesión actual: <strong className="text-zinc-900">{currentEmail}</strong>{" "}
            (sin permisos de administrador)
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleAdminLogin}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <ShieldCheck size={15} />
          )}
          Ingresar con Google Admin
        </button>

        <Link
          href="/"
          className="mt-3 inline-block text-xs font-medium text-zinc-400 hover:text-zinc-800"
        >
          ← Volver a Linnk.Pro
        </Link>
      </div>
    </div>
  );
}

function formatShortDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function AdminClient({
  initialUsers,
  adminId,
  adminEmail,
}: {
  initialUsers: AdminUserSummary[];
  adminId: string;
  adminEmail: string;
}) {
  const [users, setUsers] = useState<AdminUserSummary[]>(initialUsers);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [sortBy, setSortBy] = useState<SortType>("newest");
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { users?: AdminUserSummary[] };
        if (data.users) {
          setUsers(data.users);
          notify("Lista actualizada");
        }
      }
    } catch {
      // Ignorar
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCopyUrl(user: AdminUserSummary) {
    const url = `${window.location.origin}/${user.username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(user.id);
      notify(`Copiado: linnk.pro/${user.username}`);
      setTimeout(() => {
        setCopiedId((curr) => (curr === user.id ? null : curr));
      }, 1800);
    } catch {
      // Ignorar
    }
  }

  async function handleDeleteUser(user: AdminUserSummary) {
    setDeletingId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        notify(data.error || "No se pudo eliminar el perfil");
        setDeletingId(null);
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setConfirmDeleteId(null);
      notify(`Perfil @${user.username} eliminado`);
    } catch {
      notify("Error de conexión al eliminar");
    } finally {
      setDeletingId(null);
    }
  }

  const stats = useMemo(() => {
    const total = users.length;
    const registered = users.filter((u) => !u.isMigrated).length;
    const migrated = users.filter((u) => u.isMigrated).length;
    const withHtml = users.filter((u) => u.hasCustomHtml).length;
    const totalLinks = users.reduce((s, u) => s + u.linksCount, 0);
    const totalViews = users.reduce((s, u) => s + u.uniqueViews, 0);
    const totalClicks = users.reduce((s, u) => s + u.totalClicks, 0);
    return {
      total,
      registered,
      migrated,
      withHtml,
      totalLinks,
      totalViews,
      totalClicks,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = users.filter((u) => {
      if (filter === "registered" && u.isMigrated) return false;
      if (filter === "migrated" && !u.isMigrated) return false;
      if (filter === "html" && !u.hasCustomHtml) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.bio.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === "views") return b.uniqueViews - a.uniqueViews;
      if (sortBy === "clicks") return b.totalClicks - a.totalClicks;
      if (sortBy === "az") return a.username.localeCompare(b.username);
      return (b.createdAt || "").localeCompare(a.createdAt || "");
    });

    return list;
  }, [users, query, filter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = filteredUsers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      {/* Header Admin */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/">
              <BrandLogo size="sm" />
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              <ShieldCheck size={12} />
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-600 md:inline-block">
              {adminEmail}
            </span>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                size={13}
                className={refreshing ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-zinc-950 px-3.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
            >
              <ArrowLeft size={13} />
              Mi Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <PaymentReview />
        {/* KPIs globales */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Total perfiles</span>
              <Users size={15} className="text-zinc-950" />
            </div>
            <div className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
              {stats.total.toLocaleString("es-ES")}
            </div>
            <p className="mt-1 text-[11px] text-zinc-400">
              Activos en linnk.pro
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Registrados vs Migrados</span>
              <ShieldCheck size={15} className="text-zinc-700" />
            </div>
            <div className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
              {stats.registered}{" "}
              <span className="text-base font-semibold text-zinc-400">
                / {stats.migrated}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-400">
              {stats.registered} cuentas directas · {stats.migrated} de WordPress
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Enlaces y HTML</span>
              <Code2 size={15} className="text-zinc-700" />
            </div>
            <div className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
              {stats.totalLinks.toLocaleString("es-ES")}
            </div>
            <p className="mt-1 text-[11px] text-zinc-400">
              {stats.withHtml}{" "}
              {stats.withHtml === 1
                ? "perfil con Bloque HTML"
                : "perfiles con Bloque HTML"}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Vistas / Clics</span>
              <Eye size={15} className="text-zinc-700" />
            </div>
            <div className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
              {stats.totalViews.toLocaleString("es-ES")}{" "}
              <span className="text-base font-semibold text-zinc-400">
                / {stats.totalClicks.toLocaleString("es-ES")}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-400">
              Dispositivos únicos · clics acumulados
            </p>
          </div>
        </div>

        {/* Barra de búsqueda, filtros y ordenamiento */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-zinc-400"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por @usuario, nombre, correo o biografía..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pr-3.5 pl-9 text-base text-zinc-900 outline-none focus:border-zinc-950 focus:bg-white sm:text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: `Todos (${stats.total})` },
                    {
                      id: "registered",
                      label: `Registrados (${stats.registered})`,
                    },
                    { id: "migrated", label: `Migrados (${stats.migrated})` },
                    { id: "html", label: `Con HTML (${stats.withHtml})` },
                  ] as { id: FilterType; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setFilter(item.id);
                      setPage(1);
                    }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      filter === item.id
                        ? "bg-zinc-950 text-white"
                        : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as SortType);
                  setPage(1);
                }}
                aria-label="Ordenar perfiles"
                className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 outline-none focus:border-zinc-950 cursor-pointer"
              >
                <option value="newest">Más recientes</option>
                <option value="views">Más visitas</option>
                <option value="clicks">Más clics</option>
                <option value="az">Alfabético (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Directorio de usuarios y perfiles */}
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 text-xs text-zinc-500 sm:px-5">
            <span>
              Mostrando{" "}
              <strong className="font-semibold text-zinc-950">
                {filteredUsers.length}
              </strong>{" "}
              {filteredUsers.length === 1 ? "perfil" : "perfiles"}
            </span>
            {totalPages > 1 && (
              <span>
                Página {safePage} de {totalPages}
              </span>
            )}
          </div>

          {paginatedUsers.length === 0 ? (
            <div className="px-4 py-12 text-center text-xs text-zinc-400">
              No se encontraron perfiles con ese criterio de búsqueda.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {paginatedUsers.map((u) => {
                const initials = (u.displayName || u.username || "LP")
                  .trim()
                  .slice(0, 2)
                  .toUpperCase();
                const isSelf = u.id === adminId;
                const isConfirming = confirmDeleteId === u.id;

                return (
                  <div
                    key={u.id}
                    className="flex flex-col gap-3.5 px-4 py-3.5 transition hover:bg-zinc-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    {/* Izquierda: Avatar + Datos del usuario */}
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-white ring-1 ring-black/10 ${resolveAvatarColorClass(
                          u.avatarColor
                        )}`}
                      >
                        {u.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={u.avatarUrl}
                            alt={u.displayName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>{initials}</span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-zinc-950">
                            {u.displayName || u.username}
                          </span>
                          <Link
                            href={`/${u.username}`}
                            target="_blank"
                            className="inline-flex items-center gap-0.5 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-950 hover:text-white"
                          >
                            @{u.username}
                            <ExternalLink size={10} />
                          </Link>

                          {u.isMigrated ? (
                            <span className="rounded-full border border-zinc-200 px-2 py-0.5 text-[10px] font-medium text-zinc-500">
                              Migrado WP
                            </span>
                          ) : (
                            <span className="rounded-full bg-zinc-950 px-2 py-0.5 text-[10px] font-semibold text-white">
                              Registrado
                            </span>
                          )}

                          {u.hasCustomHtml && (
                            <span className="rounded-full border border-zinc-950 px-2 py-0.5 text-[10px] font-semibold text-zinc-950">
                              HTML
                            </span>
                          )}
                        </div>

                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-500">
                          <span className="truncate">{u.email}</span>
                          <span className="text-zinc-300">·</span>
                          <span>{formatShortDate(u.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Derecha: Métricas + Acciones */}
                    <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                      <div className="flex items-center gap-2 text-xs text-zinc-600">
                        <span
                          className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1 font-semibold text-zinc-800"
                          title="Dispositivos únicos"
                        >
                          <Eye size={12} className="text-zinc-500" />
                          {u.uniqueViews}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1 font-semibold text-zinc-800"
                          title="Cantidad de enlaces"
                        >
                          <Link2 size={12} className="text-zinc-500" />
                          {u.linksCount}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1 font-semibold text-zinc-800"
                          title="Clics totales"
                        >
                          <MousePointerClick
                            size={12}
                            className="text-zinc-500"
                          />
                          {u.totalClicks}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(u)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
                          title="Copiar enlace público"
                        >
                          {copiedId === u.id ? (
                            <Check size={14} />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>

                        <Link
                          href={`/${u.username}`}
                          target="_blank"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-950 hover:text-white"
                        >
                          Ver
                          <ExternalLink size={12} />
                        </Link>

                        {!isSelf && (
                          <>
                            {isConfirming ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={deletingId === u.id}
                                  onClick={() => handleDeleteUser(u)}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-2.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                                >
                                  {deletingId === u.id && (
                                    <Loader2
                                      size={12}
                                      className="animate-spin"
                                    />
                                  )}
                                  Borrar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="inline-flex h-8 items-center rounded-lg border border-zinc-200 px-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(u.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                title={`Eliminar @${u.username}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-zinc-100 px-4 py-3 sm:px-5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer"
              >
                ← Anterior
              </button>
              <span className="text-xs font-medium text-zinc-500">
                Página {safePage} de {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer"
              >
                Siguiente →
              </button>
            </div>
          )}
        </div>
      </main>

      {toast && (
        <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-xl">
          <Check size={14} className="text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
