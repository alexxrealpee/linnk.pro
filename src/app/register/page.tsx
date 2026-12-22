"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { GoogleIcon } from "@/components/GoogleIcon";
import { signInWithGoogleFirebase } from "@/lib/firebase-client";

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
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleGoogleRegister() {
    setError(null);
    setGoogleLoading(true);
    try {
      const googleResult = await signInWithGoogleFirebase();
      if (!googleResult) {
        setGoogleLoading(false);
        return;
      }

      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken: googleResult.idToken,
          intent: "login",
          preferredUsername: username || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No pudimos crear tu cuenta con Google.");
        setGoogleLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No pudimos continuar con Google."
      );
      setGoogleLoading(false);
    }
  }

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12 text-zinc-950">
      <Link href="/" className="mb-8">
        <BrandLogo size="md" />
      </Link>

      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-7 sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
          Crear cuenta
        </h1>
        <p className="mt-1 text-xs text-zinc-500">
          O crea tu página paso a paso desde el{" "}
          <Link href="/" className="font-medium text-zinc-950 underline">
            chat interactivo
          </Link>
          .
        </p>

        <button
          type="button"
          onClick={handleGoogleRegister}
          disabled={googleLoading || submitting}
          className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-60 cursor-pointer"
        >
          {googleLoading ? (
            <Loader2 size={17} className="animate-spin text-zinc-500" />
          ) : (
            <GoogleIcon size={18} />
          )}
          {googleLoading ? "Conectando con Google..." : "Continuar con Google"}
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-zinc-400">
          <div className="h-px flex-1 bg-zinc-200" />
          <span>o con correo</span>
          <div className="h-px flex-1 bg-zinc-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">
              Tu URL personalizada
            </label>
            <div className="flex items-center rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 focus-within:border-zinc-950 focus-within:bg-white">
              <span className="select-none text-sm text-zinc-400">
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
                className="w-full bg-transparent text-sm font-medium text-zinc-950 outline-none"
              />
              {usernameStatus === "checking" && (
                <Loader2 size={15} className="animate-spin text-zinc-400" />
              )}
              {usernameStatus === "available" && (
                <CheckCircle2 size={16} className="text-zinc-900" />
              )}
              {usernameStatus === "unavailable" && (
                <XCircle size={16} className="text-rose-500" />
              )}
            </div>
            {usernameStatus === "unavailable" && usernameReason && (
              <p className="mt-1 text-xs text-rose-600">{usernameReason}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">
              Nombre visible o marca
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ej. María Gómez"
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-950 outline-none transition focus:border-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">
              Correo electrónico
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-950 outline-none transition focus:border-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">
              Contraseña
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-950 outline-none transition focus:border-zinc-950"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || usernameStatus === "unavailable"}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Creando...
              </>
            ) : (
              <>
                Crear mi linnk.pro
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-500">
          ¿Ya tienes cuenta?{" "}
          <Link
            href="/login"
            className="font-semibold text-zinc-950 underline underline-offset-4 hover:text-zinc-700"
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
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="animate-spin text-zinc-400" size={22} />
        </div>
      }
    >
      <RegisterFormContent />
    </Suspense>
  );
}
