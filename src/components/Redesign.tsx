"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import type { PublicProfile } from "@/types";

type Style = Pick<PublicProfile, "themeId" | "buttonStyle">;
type Balance = {
  admin?: boolean;
  credits: number;
  version: number;
  state: string;
};
const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50";
async function call(action: string, data: unknown = {}) {
  const res = await fetch("/api/redesign?action=" + action, {
    method: "POST",
    headers: { "X-Linnk": "redesign" },
    body: data instanceof File ? data : JSON.stringify(data),
  });
  const result = await res.json().catch(() => ({ error: "Intenta de nuevo." }));
  if (!res.ok || result.error)
    throw new Error(result.error || "Intenta de nuevo.");
  return result;
}
export function Redesign({
  profile,
  published,
  onDesign,
  disabled = false,
  htmlPreview = false,
}: {
  profile: PublicProfile;
  published: boolean;
  onDesign: (style: Style) => void;
  disabled?: boolean;
  htmlPreview?: boolean;
}) {
  const [wallet, setWallet] = useState<Balance>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File>();
  const modal = useRef<HTMLDialogElement>(null);
  const loading = useRef<HTMLDialogElement>(null);
  const pending = wallet?.state === "pending";
  const eligible =
    (htmlPreview && !published) ||
    (!profile.customHtml?.trim() && profile.profileLayout !== "showcase");
  useEffect(() => {
    if (!eligible) return;
    let active = true;
    const refresh = () =>
      call("status")
        .then((w) => {
          if (active) setWallet(w);
        })
        .catch(() => {});
    void refresh();
    const timer = pending ? setInterval(refresh, 15000) : undefined;
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pending, eligible]);
  if (!eligible || !wallet) return null;
  async function run(upload = false) {
    if (!wallet || busy) return;
    setMessage("");
    if (!upload && !wallet.credits && wallet.admin) {
      setMessage("La cuenta administradora no puede aprobar pagos propios.");
      return;
    }
    if (!upload && !wallet.credits) {
      modal.current?.showModal();
      return;
    }
    if (upload && (!file || file.size > 2097152)) {
      setMessage("Elige un JPG o PNG de hasta 2 MB.");
      return;
    }
    if (!upload) loading.current?.showModal();
    setBusy(true);
    try {
      const result = upload
        ? await call("receipt", file)
        : await call("generate", {
            published,
            version: wallet.version,
            themeId: profile.themeId,
            buttonStyle: profile.buttonStyle,
            bio: profile.bio.slice(0, 400),
            titles: profile.links
              .filter((l) => l.active)
              .slice(0, 12)
              .map((l) => l.title.slice(0, 80)),
            photoBackground: Boolean(profile.backgroundImageUrl),
          });
      setWallet({ ...result, admin: wallet.admin });
      if (upload) {
        modal.current?.close();
        setFile(undefined);
      } else {
        onDesign(result.style);
        setMessage(
          published ? "Nuevo diseño publicado." : htmlPreview ? "" : "Diseño listo para publicar.",
        );
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Revisa tu conexión.");
      await call("status")
        .then(setWallet)
        .catch(() => {});
    } finally {
      loading.current?.close();
      setBusy(false);
    }
  }
  return (
    <section className="my-4 space-y-2 rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-950">
      <button
        type="button"
        className={primary + " w-full"}
        disabled={busy || disabled || pending}
        onClick={() => run()}
      >
        <Sparkles size={16} />
        {pending
          ? "Comprobante en revisión"
          : busy
            ? "Procesando…"
            : "Rediseñar con IA"}
      </button>
      <p className="text-xs text-zinc-600" aria-live="polite">
        {pending
          ? "Al confirmar tu pago activaremos dos rediseños."
          : wallet.credits
            ? (wallet.credits === 1
                ? "Queda 1 rediseño"
                : "Quedan " + wallet.credits + " rediseños") +
              (wallet.state === "free" ? " gratis." : ".")
            : (wallet.state === "rejected"
                ? "Pago sin confirmar. Revisa el comprobante. "
                : "") + "2 rediseños más por $3.000 COP."}
      </p>
      {!!wallet.credits && (
        <p className="text-xs text-zinc-500">
          La IA usa tu biografía y los títulos de tus enlaces para elegir otro
          tema y estilo de botones.{" "}
          {published
            ? "El cambio se publica al instante."
            : "Verás el cambio en la vista previa."}
        </p>
      )}
      {htmlPreview && !!wallet.credits && (
        <p className="text-xs text-zinc-600">
          Cada propuesta usa un rediseño. Se aplican colores y estilos de botones
          al HTML. Revisa la vista previa y guarda para publicar.
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <dialog
        ref={loading}
        onCancel={(e) => e.preventDefault()}
        className="m-auto rounded-2xl p-6 backdrop:bg-black/40"
      >
        Creando tu nuevo diseño…
      </dialog>
      <dialog
        ref={modal}
        className="m-auto w-[90%] max-w-sm rounded-3xl p-6 backdrop:bg-black/50"
      >
        <h2 className="text-xl font-bold">Dos rediseños más</h2>
        <p className="my-3">
          Paga <strong>$3.000 COP</strong> por Nequi al
        </p>
        <div className="flex items-center justify-between rounded-xl bg-zinc-100 p-3">
          <strong className="text-lg">321 973 0865</strong>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText("3219730865");
                setMessage("Número copiado.");
              } catch {
                setMessage("Copia el número manualmente.");
              }
            }}
          >
            Copiar
          </button>
        </div>
        <p className="my-4 text-sm">
          Adjunta el comprobante. Activaremos los dos usos cuando verifiquemos
          el ingreso. Si ya pagaste, evita repetir el pago.
        </p>
        <input
          aria-label="Comprobante JPG o PNG"
          className="w-full text-xs file:rounded-lg file:bg-zinc-100 file:p-2"
          type="file"
          accept="image/png,image/jpeg"
          onChange={(e) => setFile(e.target.files?.[0])}
        />
        <p role="status" className="my-2 text-sm">
          {message}
        </p>
        <button
          type="button"
          className={primary + " w-full"}
          disabled={busy || !file}
          onClick={() => run(true)}
        >
          {busy ? "Enviando…" : "Subir comprobante"}
        </button>
        <button
          type="button"
          className="mt-3 w-full"
          onClick={() => modal.current?.close()}
        >
          Cerrar
        </button>
      </dialog>
    </section>
  );
}

export function PaymentReview() {
  const [payment, setPayment] = useState<{
    id: string;
    username: string;
    image: string;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    try {
      const r = await call("queue");
      setPayment(r.payment);
      setMessage(r.payment ? "" : "Sin pagos pendientes.");
    } catch (e) {
      setMessage((e as Error).message);
    }
  }
  async function decide(approve: boolean) {
    if (!payment) return;
    const reference = approve
      ? window.prompt(
          "Confirma el ingreso de $3.000 en Nequi e ingresa la referencia de la transferencia.",
        )
      : undefined;
    if (approve ? !reference : !window.confirm("¿Rechazar el comprobante?"))
      return;
    setBusy(true);
    try {
      await call("review", { id: payment.id, approve, reference });
      setPayment(null);
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 text-zinc-950">
      <button type="button" disabled={busy} className={primary} onClick={load}>
        Revisar pagos de rediseños
      </button>
      <p role="status">{message}</p>
      {payment && (
        <div className="space-y-3">
          <strong>@{payment.username} · $3.000 COP por 2 rediseños</strong>
          <img
            src={payment.image}
            className="max-h-[60vh] max-w-full object-contain"
            alt="Comprobante de Nequi"
          />
          <button
            type="button"
            disabled={busy}
            className={primary}
            onClick={() => decide(true)}
          >
            Confirmar ingreso
          </button>
          <button
            type="button"
            disabled={busy}
            className="ml-4"
            onClick={() => decide(false)}
          >
            Rechazar
          </button>
        </div>
      )}
    </section>
  );
}
