import { Suspense } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { ChatBuilderHome } from "@/components/ChatBuilderHome";
import {
  getGooglePendingPayload,
  getSessionUserId,
  isGoogleAuthConfigured,
} from "@/lib/auth";
import { db } from "@/lib/db";
import { buildHomeJsonLd, HOME_FAQS } from "@/lib/seo";

export const dynamic = "force-dynamic";

const SEO_PILLARS = [
  {
    tag: "01 · Tarjeta digital",
    title: "Tu tarjeta de presentación digital con código QR",
    description:
      "Comparte tu contacto profesional, WhatsApp, portafolio, catálogo o ubicación en reuniones y eventos mediante una URL corta y un código QR listo para escanear.",
  },
  {
    tag: "02 · Tu biografía",
    title: "El enlace definitivo para tu bio en Instagram y TikTok",
    description:
      "Supera el límite de un solo enlace en redes sociales. Convierte tu biografía en una página minimalista que dirige a tu audiencia hacia tu contenido, tienda o reservas.",
  },
  {
    tag: "03 · Centralización",
    title: "Todos tus enlaces en un solo lugar, sin distracciones",
    description:
      "Unifica redes sociales, videos, música, tiendas online y canales de atención con diseño editorial limpio, carga instantánea en móvil y estadísticas de clics.",
  },
];

export default async function HomePage() {
  const sessionUserId = await getSessionUserId();
  const user = sessionUserId ? await db.findUserById(sessionUserId) : null;
  const googlePending = await getGooglePendingPayload();
  const homeJsonLd = buildHomeJsonLd();

  return (
    <div className="bg-white text-zinc-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <main>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-white text-xs text-zinc-400">
              Cargando...
            </div>
          }
        >
          <ChatBuilderHome
            sessionUser={
              user
                ? {
                    username: user.username,
                    displayName: user.displayName,
                    email: user.email,
                  }
                : null
            }
            hasGooglePending={Boolean(googlePending)}
            googleEnabled={isGoogleAuthConfigured()}
          />
        </Suspense>

        {/* Sección editorial minimalista indexable por buscadores (debajo del pliegue) */}
        <section
          aria-labelledby="seo-overview-heading"
          className="border-t border-zinc-200 bg-zinc-50 px-4 py-20 sm:px-6"
        >
          <div className="mx-auto max-w-5xl">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                Identidad digital minimalista
              </p>
              <h2
                id="seo-overview-heading"
                className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl"
              >
                Tu tarjeta digital, tu biografía y todos tus enlaces en un solo
                lugar
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                Diseñado para creadores, marcas, profesionales independientes y
                empresas que buscan una presencia limpia, rápida y memorable en{" "}
                <strong className="font-semibold text-zinc-900">
                  Linnk.Pro
                </strong>
                .
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-3">
              {SEO_PILLARS.map((item) => (
                <article
                  key={item.tag}
                  className="rounded-2xl border border-zinc-200 bg-white p-6"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    {item.tag}
                  </span>
                  <h3 className="mt-2.5 text-base font-semibold leading-snug text-zinc-950">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Preguntas frecuentes (alineadas con Schema.org FAQPage) */}
        <section
          aria-labelledby="seo-faq-heading"
          className="border-t border-zinc-200 bg-white px-4 py-20 sm:px-6"
        >
          <div className="mx-auto max-w-3xl">
            <h2
              id="seo-faq-heading"
              className="text-2xl font-bold tracking-tight text-zinc-950"
            >
              Preguntas frecuentes
            </h2>
            <p className="mt-2 text-sm text-zinc-500">
              Todo sobre cómo crear y compartir tu tarjeta digital y enlace en
              biografía.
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
      </main>

      <footer className="border-t border-zinc-200 bg-white px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 text-xs text-zinc-500 sm:flex-row">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span>· Tarjeta digital y todos tus enlaces en un solo lugar.</span>
          </div>
          <nav
            aria-label="Enlaces legales y de acceso"
            className="flex items-center gap-5"
          >
            <Link href="/login" className="hover:text-zinc-950">
              Iniciar sesión
            </Link>
            <Link href="/register" className="hover:text-zinc-950">
              Crear cuenta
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
