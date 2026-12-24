import QRCode from "qrcode";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Code2,
  Facebook,
  Globe,
  Instagram,
  LayoutDashboard,
  Link2,
  MessageCircle,
  Youtube,
  MessageSquare,
  QrCode,
} from "lucide-react";
import { BrandLogo, BrandMark } from "@/components/BrandLogo";
import { LandingTriggerInput } from "@/components/LandingTriggerInput";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { buildHomeJsonLd, HOME_FAQS } from "@/lib/seo";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    number: "01",
    title: "Diseña en el chat o pega tu HTML",
    description:
      "Haz clic en el campo superior para abrir el chat: elige tu URL, sube foto de perfil, foto de fondo y pega tus enlaces, o inserta tu propio bloque HTML/CSS.",
  },
  {
    number: "02",
    title: "Conecta con Google antes de publicar",
    description:
      "Cuando tu vista previa esté lista, inicia sesión con un clic usando tu cuenta de Google para vincular y publicar tu dirección linnk.pro/tu-nombre.",
  },
  {
    number: "03",
    title: "Comparte y edita desde tu Dashboard",
    description:
      "Descarga tu código QR, comparte tu tarjeta digital en Instagram, TikTok o WhatsApp y edita tus enlaces o bloques HTML cuando quieras.",
  },
];

const SEO_PILLARS = [
  {
    icon: QrCode,
    tag: "Tarjeta digital",
    title: "Tarjeta de presentación digital con código QR",
    description:
      "Reemplaza las tarjetas físicas por una URL memorable y un código QR descargable para compartir tu contacto, WhatsApp, catálogo o portafolio al instante.",
  },
  {
    icon: MessageSquare,
    tag: "Tu biografía",
    title: "El enlace definitivo para tu bio en Instagram y TikTok",
    description:
      "Supera el límite de un único enlace en redes sociales. Dirige a tus seguidores hacia tus canales oficiales, tienda online, reservas o contenido reciente.",
  },
  {
    icon: Code2,
    tag: "Bloque HTML libre",
    title: "Libertad total para insertar tu propio código HTML",
    description:
      "¿Tienes tu propio diseño en HTML y CSS? Pégalo en bloque arriba o debajo de tus enlaces, o reemplaza toda la página con tu maquetación personalizada.",
  },
  {
    icon: BarChart3,
    tag: "Analíticas reales",
    title: "Todos tus enlaces en un solo lugar, con métricas",
    description:
      "Consulta cuántas personas visitan tu tarjeta digital, qué botones reciben más clics y cuál es tu tasa de conversión desde un panel minimalista.",
  },
];

// The four-module white margin keeps the surrounding artwork clear of the QR.
const qrMatrix = QRCode.create("https://linnk.pro/chat", { errorCorrectionLevel: "M" }).modules;
const qrSize = qrMatrix.size + 8;
const qrPath = Array.from(qrMatrix.data, (dark, i) =>
  dark ? `M${4 + i % qrMatrix.size} ${4 + Math.floor(i / qrMatrix.size)}h1v1h-1z` : ""
).join("");

export default async function HomePage() {
  const sessionUserId = await getSessionUserId();
  const user = sessionUserId ? await db.findUserById(sessionUserId) : null;
  const homeJsonLd = buildHomeJsonLd();

  return (
    <div className="min-h-screen bg-white text-zinc-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Navbar Blanco y Negro Minimalista */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Inicio Linnk.Pro">
            <BrandLogo size="sm" />
          </Link>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-7 text-xs font-medium text-zinc-600 md:flex"
          >
            <a href="#como-funciona" className="transition hover:text-zinc-950">
              Cómo funciona
            </a>
            <a href="#bloque-html" className="transition hover:text-zinc-950">
              Bloque HTML
            </a>
            <a href="#caracteristicas" className="transition hover:text-zinc-950">
              Tarjeta digital
            </a>
            <a href="#preguntas" className="transition hover:text-zinc-950">
              Preguntas
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  href="/chat"
                  className="hidden rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 sm:inline-block"
                >
                  Abrir estudio
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                >
                  <LayoutDashboard size={13} />
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
                >
                  Iniciar sesión
                </Link>
                <Link
                  href="/chat"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                >
                  Crear gratis
                  <ArrowRight size={13} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Minimalista Blanco y Negro con Input directo hacia /chat */}
        <section className="border-b border-zinc-200 px-4 pt-16 pb-20 sm:px-6 sm:pt-24 sm:pb-28">
          <div className="mx-auto max-w-4xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1 text-xs font-medium text-zinc-700">
              <BrandMark size={12} />
              Tarjeta digital · Tu biografía · Todos tus enlaces
            </div>

            <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight text-zinc-950 sm:text-6xl sm:leading-[1.06]">
              Todo lo que eres en un solo y sencillo enlace.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-balance text-sm leading-relaxed text-zinc-600 sm:text-base">
              Conecta todas tus redes sociales, tus enlaces y la página web de
              tu marca personal o empresa con{" "}
              <strong className="text-zinc-950">Linnk.Pro</strong>.
            </p>

            {/* Input que redirige automáticamente a /chat al hacer clic */}
            <div className="mt-10">
              <LandingTriggerInput />
            </div>

            <div
              role="img"
              aria-label="Instagram, Facebook, YouTube, mensajes, enlaces y tu sitio web se reúnen en linnk.pro/tu-marca"
              className="mx-auto mt-9 max-w-md text-zinc-950"
            >
              <div className="grid grid-cols-6 justify-items-center">
                {[Instagram, Facebook, Youtube, MessageCircle, Link2, Globe].map(
                  (Icon, index) => (
                    <span
                      key={index}
                      className="grid size-10 place-items-center rounded-xl border border-zinc-200 bg-white shadow-sm sm:size-12 sm:rounded-2xl"
                    >
                      <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  )
                )}
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 0 360 68"
                className="block w-full"
                fill="none"
                stroke="#a1a1aa"
                strokeWidth="1.25"
              >
                {[30, 90, 150, 210, 270, 330].map((x) => (
                  <path
                    key={x}
                    d={`M${x} 0 V10 C${x} 43 180 20 180 56`}
                  />
                ))}
                <path d="M180 56 V68" />
                <circle cx="180" cy="54" r="4" fill="currentColor" stroke="white" />
              </svg>
              <span className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-5 py-3 text-sm font-semibold text-white shadow-md">
                <BrandMark size={18} />
                <span>linnk.pro/<span className="text-zinc-300">tu-marca</span></span>
              </span>
            </div>
            <div aria-hidden="true" className="mx-auto h-5 w-px bg-zinc-400" />
            <Link
              href="/chat"
              aria-label="Escanea el código QR o toca para crear tu Linnk.Pro"
              className="mx-auto block w-fit overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <svg
                aria-hidden="true"
                width={qrSize * 3}
                height={qrSize * 3}
                viewBox={`0 0 ${qrSize} ${qrSize}`}
                shapeRendering="crispEdges"
              >
                <path d={qrPath} fill="#09090b" />
              </svg>
            </Link>
          </div>

          {/* Demostración visual sobria en Blanco y Negro: Chat vs HTML */}
          <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-2">
            {/* Tarjeta 1: Creación por Chat */}
            <Link
              href="/chat"
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50 p-6 transition hover:border-zinc-950"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    <MessageSquare size={13} />
                    Modo 01 · Asistente por Chat
                  </span>
                  <ArrowUpRight
                    size={16}
                    className="text-zinc-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-zinc-950"
                  />
                </div>
                <h2 className="mt-3 text-lg font-semibold text-zinc-950">
                  Créalo conversando en menos de un minuto
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                  El chat verifica tu URL, recorta tu foto de perfil, aplica tu
                  imagen de fondo y organiza tus botones de WhatsApp, Instagram,
                  TikTok o tienda mientras ves el resultado en vivo.
                </p>
              </div>

              <div className="mt-6 space-y-2 rounded-xl border border-zinc-200 bg-white p-4 text-xs">
                <div className="flex items-center gap-2 text-zinc-600">
                  <BrandMark size={13} className="text-zinc-950" />
                  <span>¿Qué nombre quieres para tu enlace?</span>
                </div>
                <div className="ml-auto w-fit rounded-lg bg-zinc-950 px-3 py-1.5 font-medium text-white">
                  linnk.pro/estudio-norte
                </div>
                <div className="flex items-center gap-2 text-zinc-600">
                  <BrandMark size={13} className="text-zinc-950" />
                  <span>Disponible. Sube tu foto o pega tus enlaces.</span>
                </div>
              </div>
            </Link>

            {/* Tarjeta 2: Bloque HTML Propio */}
            <Link
              href="/chat?mode=html"
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50 p-6 transition hover:border-zinc-950"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    <Code2 size={14} />
                    Modo 02 · Bloque HTML Propio
                  </span>
                  <ArrowUpRight
                    size={16}
                    className="text-zinc-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-zinc-950"
                  />
                </div>
                <h2 className="mt-3 text-lg font-semibold text-zinc-950">
                  Pega tu propio HTML y diséñalo a tu manera
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                  Inserta bloques HTML y CSS personalizados arriba o debajo de
                  tus enlaces, o reemplaza toda la tarjeta con tu propio código
                  sin plantillas rígidas.
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-zinc-900 bg-zinc-950 p-4 font-mono text-[11px] leading-relaxed text-zinc-300">
                <div className="text-zinc-500">
                  &lt;!-- Tu propio bloque HTML --&gt;
                </div>
                <div>&lt;section class=&quot;mi-tarjeta&quot;&gt;</div>
                <div className="pl-3 text-white">
                  &lt;h2&gt;Portafolio 2026&lt;/h2&gt;
                </div>
                <div className="pl-3">
                  &lt;a href=&quot;https://...&quot;&gt;Agendar cita →&lt;/a&gt;
                </div>
                <div>&lt;/section&gt;</div>
              </div>
            </Link>
          </div>
        </section>

        {/* Cómo funciona (3 pasos limpios) */}
        <section
          id="como-funciona"
          className="border-b border-zinc-200 bg-white px-4 py-20 sm:px-6"
        >
          <div className="mx-auto max-w-5xl">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                Flujo directo
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                De la idea a tu URL publicada en tres pasos
              </h2>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-3">
              {STEPS.map((step) => (
                <div
                  key={step.number}
                  className="rounded-2xl border border-zinc-200 bg-white p-6"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 font-mono text-xs font-semibold text-white">
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-zinc-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bloque destacado Blanco sobre Negro sólido (sin degradados): HTML Personalizado */}
        <section
          id="bloque-html"
          className="border-b border-zinc-900 bg-zinc-950 px-4 py-20 text-white sm:px-6"
        >
          <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-12">
            <div className="md:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-300">
                <Code2 size={13} />
                Control creativo total
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-4xl">
                Agrega tu propio bloque HTML y diséñalo exactamente como quieras
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
                Si ya tienes una tarjeta maquetada, un catálogo, una tabla de
                servicios o un bloque generado con código, solo pega tu HTML y
                publícalo bajo tu dirección{" "}
                <strong className="text-white">linnk.pro/tu-nombre</strong>.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/chat?mode=html"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
                >
                  <Code2 size={15} />
                  Abrir editor de Bloque HTML
                </Link>
                <Link
                  href="/chat"
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-5 py-3 text-xs font-semibold text-white transition hover:bg-zinc-900"
                >
                  Diseñar con el Chat
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 md:col-span-5">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3 text-xs text-zinc-400">
                <span className="font-mono">bloque-personalizado.html</span>
                <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] uppercase text-zinc-300">
                  HTML + CSS
                </span>
              </div>
              <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-zinc-200">
{`<div style="border:1px solid #000;
  padding:20px;border-radius:16px;">
  <h3>Estudio Minimal</h3>
  <p>Arquitectura & Diseño</p>
  <a href="https://wa.me/...">
    Contactar ahora →
  </a>
</div>`}
              </pre>
            </div>
          </div>
        </section>

        {/* Pilares SEO: Tarjeta Digital, Biografía, Todos tus enlaces */}
        <section
          id="caracteristicas"
          className="border-b border-zinc-200 bg-zinc-50 px-4 py-20 sm:px-6"
        >
          <div className="mx-auto max-w-5xl">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                Plataforma minimalista
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                Más que un link en bio: tu tarjeta de presentación digital
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                Todo lo necesario para centralizar tu presencia digital con
                estética limpia en blanco y negro, carga instantánea y métricas
                claras.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {SEO_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.tag}
                    className="rounded-2xl border border-zinc-200 bg-white p-6"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-950">
                        <Icon size={15} />
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-zinc-950">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Preguntas frecuentes (Schema.org FAQPage) */}
        <section
          id="preguntas"
          className="border-b border-zinc-200 bg-white px-4 py-20 sm:px-6"
        >
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950">
              Preguntas frecuentes
            </h2>
            <p className="mt-2 text-sm text-zinc-500">
              Respuestas claras sobre tu tarjeta digital, biografía y bloques
              HTML en Linnk.Pro.
            </p>

            <div className="mt-8 divide-y divide-zinc-200 border-y border-zinc-200">
              {HOME_FAQS.map((faq) => (
                <details key={faq.question} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-zinc-950">
                    <span>{faq.question}</span>
                    <span className="text-lg font-normal text-zinc-400 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2.5 pr-8 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Final Blanco y Negro */}
        <section className="px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
              Empieza a diseñar tu Linnk.Pro ahora
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-500">
              Haz clic en el campo para abrir el asistente o pega directamente
              tu propio bloque HTML.
            </p>
            <div className="mt-8">
              <LandingTriggerInput />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-zinc-500 sm:flex-row">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span>· Tarjeta digital y todos tus enlaces en un solo lugar.</span>
          </div>
          <nav
            aria-label="Enlaces de pie de página"
            className="flex items-center gap-5"
          >
            <Link href="/chat" className="hover:text-zinc-950">
              Diseñar en Chat
            </Link>
            <Link href="/chat?mode=html" className="hover:text-zinc-950">
              Bloque HTML
            </Link>
            <Link href="/login" className="hover:text-zinc-950">
              Iniciar sesión
            </Link>
            <a href="/sitemap.xml" className="hover:text-zinc-950">
              Sitemap
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
