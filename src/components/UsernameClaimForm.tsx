"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, XCircle } from "lucide-react";

export function UsernameClaimForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [status, setStatus] = useState<
    "idle" | "checking" | "available" | "unavailable"
  >("idle");
  const [reason, setReason] = useState<string | undefined>();

  useEffect(() => {
    const clean = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
    if (!clean) {
      setStatus("idle");
      setReason(undefined);
      return;
    }

    setStatus("checking");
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
          setStatus("available");
          setReason(undefined);
        } else {
          setStatus("unavailable");
          setReason(data.reason || "No disponible.");
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStatus("idle");
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [username]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
    if (clean) {
      router.push(`/register?username=${encodeURIComponent(clean)}`);
    } else {
      router.push("/register");
    }
  }

  return (
    <div className="w-full max-w-xl">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/5 sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center rounded-xl bg-slate-50 px-3.5 py-3">
          <span className="select-none text-sm font-semibold text-slate-400">
            linnk.pro/
          </span>
          <input
            type="text"
            value={username}
            onChange={(e) =>
              setUsername(
                e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, "")
              )
            }
            placeholder="tu-nombre"
            maxLength={30}
            className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
            aria-label="Elige tu nombre de usuario"
          />
          {status === "checking" && (
            <Loader2 size={16} className="shrink-0 animate-spin text-slate-400" />
          )}
          {status === "available" && (
            <CheckCircle2 size={17} className="shrink-0 text-emerald-500" />
          )}
          {status === "unavailable" && (
            <XCircle size={17} className="shrink-0 text-rose-500" />
          )}
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-600 cursor-pointer"
        >
          Reclamar URL
          <ArrowRight size={16} />
        </button>
      </form>

      <div className="mt-2.5 min-h-[20px] px-1 text-xs">
        {status === "available" && (
          <p className="font-medium text-emerald-600">
            ¡Excelente! <strong>linnk.pro/{username}</strong> está disponible.
          </p>
        )}
        {status === "unavailable" && (
          <p className="font-medium text-rose-600">{reason}</p>
        )}
        {status === "idle" && (
          <p className="text-slate-500">
            Gratis para empezar. Crea tu página en menos de 60 segundos.
          </p>
        )}
      </div>
    </div>
  );
}
