"use client";

import { useEffect, useRef, useState } from "react";
import { THEMES, BUTTON_STYLES } from "@/lib/themes";
import { ArrowUp, Sparkles } from "lucide-react";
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
  const [instruction, setInstruction] = useState("");
  const [turns, setTurns] = useState<{ request: string; reply: string }[]>([]);
  const [wallet, setWallet] = useState<Balance>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File>();
  const modal = useRef<HTMLDialogElement>(null);
  const loading = useRef<HTMLDialogElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const box = thread.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [turns, message, busy]);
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
  if (!eligible) return null;
  if (!wallet)
    return htmlPreview ? (
      <p className="my-4 text-sm text-zinc-500">
        Esperando conexión con el asistente. Puedes editar el código en las
        opciones avanzadas.
      </p>
    ) : null;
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
            instruction: instruction.trim() || undefined,
            previousRequest: instruction.trim()
              ? turns.at(-1)?.request
              : undefined,
            htmlCard: Boolean(profile.customHtml?.trim()),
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
        const choice: Style = result.style;
        const palette = profile.customHtml?.trim()
          ? {
              minimal: "Blanco",
              obsidian: "Negro",
              aurora: "Lavanda",
              ocean: "Azul claro",
              sunset: "Naranja",
              forest: "Verde",
              paper: "Crema",
              midnight: "Azul noche",
            }[choice.themeId]
          : THEMES[choice.themeId].name;
        const shape = BUTTON_STYLES.find(
          (item) => item.id === choice.buttonStyle,
        )?.label;
        setTurns((prev) => [
          ...prev,
          {
            request: instruction.trim() || "Sorpréndeme",
            reply:
              "Te propongo el tema " +
              palette +
              " y botones de estilo " +
              shape +
              ".",
          },
        ]);
        setInstruction("");
        onDesign(choice);
        setMessage(
          published
            ? "Nuevo diseño publicado."
            : htmlPreview
              ? ""
              : "Diseño listo para publicar.",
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
    <section
      className={
        htmlPreview
          ? "flex min-h-[265px] flex-1 flex-col px-3 pb-2 text-sm sm:px-5"
          : "my-4 flex h-[380px] flex-col rounded-2xl border border-zinc-200 bg-white p-3 text-sm"
      }
    >
      <div
        ref={thread}
        role="log"
        aria-label="Conversación de diseño"
        className="min-h-16 flex-1 space-y-3 overflow-y-auto overscroll-contain py-3"
      >
        <div className="flex items-start gap-2">
          <Sparkles size={18} className="mt-0.5 shrink-0" />
          <p>
            ¿Cómo quieres tu tarjeta? Cuéntame qué colores y botones te gustan.
          </p>
        </div>
        {turns.map((turn, index) => (
          <div key={index} className="space-y-3">
            <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-2xl bg-zinc-100 px-4 py-2">
              {turn.request}
            </p>
            <div className="flex items-start gap-2">
              <Sparkles size={18} className="mt-0.5 shrink-0" />
              <p>{turn.reply}</p>
            </div>
          </div>
        ))}
        {message && (
          <p role="status" className="text-sm font-medium">
            {message}
          </p>
        )}
      </div>
      {!pending && !turns.length && (
        <div className="flex shrink-0 gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          {[
            "Negro con botones redondos",
            "Blanco con botones rectos",
            "Tonos verdes",
          ].map((example) => (
            <button
              type="button"
              key={example}
              className="shrink-0 rounded-full border border-zinc-200 px-3 py-1.5 text-xs hover:bg-zinc-50"
              onClick={() => {
                setInstruction(example);
                composer.current?.focus();
              }}
            >
              {example}
            </button>
          ))}
        </div>
      )}
      {pending ? (
        <p className="py-3">
          Comprobante en revisión. Al confirmar tu pago activaremos dos
          rediseños.
        </p>
      ) : (
        <div className="flex shrink-0 items-end gap-2 rounded-[1.6rem] border border-zinc-300 bg-white p-1.5 pl-4 shadow-sm focus-within:border-zinc-900">
          <textarea
            ref={composer}
            rows={1}
            maxLength={400}
            aria-label="Instrucciones de diseño"
            className="max-h-28 min-w-0 flex-1 resize-none bg-transparent py-2 text-base leading-5 outline-none [field-sizing:content] sm:text-sm"
            placeholder={
              turns.length ? "¿Qué quieres ajustar?" : "Describe tu diseño…"
            }
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                window.matchMedia("(pointer: fine)").matches
              ) {
                e.preventDefault();
                if (instruction.trim() && !disabled && !busy) void run();
              }
            }}
          />
          <button
            type="button"
            aria-label={
              !wallet.credits ? "Ver opciones de pago" : "Enviar a la IA"
            }
            disabled={
              busy || disabled || (!!wallet.credits && !instruction.trim())
            }
            onClick={() => run()}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-zinc-950 text-white disabled:opacity-30"
          >
            <ArrowUp size={20} />
          </button>
        </div>
      )}
      <div
        className="shrink-0 pt-1.5 text-center text-[11px] leading-4 text-zinc-500"
        aria-live="polite"
      >
        {!pending &&
          (wallet.credits ? (
            <>
              <span>
                {wallet.credits}{" "}
                {wallet.credits === 1 ? "rediseño" : "rediseños"}
                {wallet.state === "free" ? " gratis" : ""} · Cada propuesta usa
                uno.{" "}
                {published
                  ? "Se publica al instante."
                  : "Guarda para publicar."}
              </span>
              <button
                type="button"
                className="ml-2 underline"
                disabled={busy || disabled || !!instruction.trim()}
                onClick={() => run()}
              >
                Sorpréndeme
              </button>
              <p>
                La IA recibe tus indicaciones, biografía y títulos de enlaces.
              </p>
            </>
          ) : (
            <button
              type="button"
              className="py-1 text-xs font-medium underline"
              disabled={busy || disabled}
              onClick={() => run()}
            >
              {wallet.state === "rejected" ? "Pago sin confirmar. " : ""}2
              rediseños por $3.000 COP · Ver opciones
            </button>
          ))}
      </div>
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
