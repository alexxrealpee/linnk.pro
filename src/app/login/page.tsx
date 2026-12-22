"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { GoogleIcon } from "@/components/GoogleIcon";
import { signInWithGoogleFirebase } from "@/lib/firebase-client";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    oauthError === "google_not_configured"
      ? "Google OAuth aún no está configurado en el servidor (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET). Inicia sesión con tu correo abajo."
      : oauthError && oauthError !== "google_cancelled"
        ? "No pudimos iniciar sesión con Google. Intenta de nuevo."
        : null
  );
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleGoogleLogin() {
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
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No pudimos iniciar sesión con Google.");
        setGoogleLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No pudimos iniciar sesión con Google."
      );
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Credenciales inválidas.");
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
          Iniciar sesión
        </h1>
        <p className="mt-1 text-xs text-zinc-500">
          Accede a tu Dashboard para editar tu linnk.pro.
        </p>

        <button
          type="button"
          onClick={handleGoogleLogin}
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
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
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Ingresando...
              </>
            ) : (
              <>
                Entrar al Dashboard
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-500">
          ¿Aún no tienes página?{" "}
          <Link
            href="/"
            className="font-semibold text-zinc-950 underline underline-offset-4 hover:text-zinc-700"
          >
            Créala en el chat
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="animate-spin text-zinc-400" size={22} />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
