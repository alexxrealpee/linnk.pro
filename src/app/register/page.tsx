"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  XCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialUsername = (searchParams.get("username") || "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState(initialUsername);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "unavailable"
  >("idle");
  const [usernameReason, setUsernameReason] = useState<string | undefined>();

  useEffect(() => {
    const clean = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
    if (!clean) {
      setUsernameStatus("idle");
      setUsernameReason(undefined);
      return;
    }

    setUsernameStatus("checking");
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
          setUsernameStatus("available");
          setUsernameReason(undefined);
        } else {
          setUsernameStatus("unavailable");
          setUsernameReason(data.reason);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setUsernameStatus("idle");
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [username]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          username,
          email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No pudimos crear tu cuenta.");
        setSubmitting(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Link href="/" className="mb-8">
        <BrandLogo size="lg" />
      </Link>

      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">
          Crea tu cuenta gratis
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Elige tu URL única y empieza a compartir tus enlaces.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Tu URL personalizada
            </label>
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-violet-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-100">
              <span className="select-none text-sm font-medium text-slate-400">
                linnk.pro/
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) =>
                  setUsername(
                    e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, "")
                  )
                }
                placeholder="tu-nombre"
                maxLength={30}
                className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none"
              />
              {usernameStatus === "checking" && (
                <Loader2 size={16} className="animate-spin text-slate-400" />
              )}
              {usernameStatus === "available" && (
                <CheckCircle2 size={17} className="text-emerald-500" />
              )}
              {usernameStatus === "unavailable" && (
                <XCircle size={17} className="text-rose-500" />
              )}
            </div>
            {usernameStatus === "available" && (
              <p className="mt-1 text-xs font-medium text-emerald-600">
                ¡Disponible!
              </p>
            )}
            {usernameStatus === "unavailable" && usernameReason && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {usernameReason}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Nombre visible o marca
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ej. María Gómez"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Correo electrónico
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Contraseña
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || usernameStatus === "unavailable"}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Creando tu página...
              </>
            ) : (
              <>
                Crear mi linnk.pro
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          ¿Ya tienes cuenta?{" "}
          <Link
            href="/login"
            className="font-semibold text-violet-600 hover:text-violet-800"
          >
            Iniciar sesión
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <Loader2 className="animate-spin text-violet-600" size={28} />
        </div>
      }
    >
      <RegisterFormContent />
    </Suspense>
  );
}
