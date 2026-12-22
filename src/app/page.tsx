import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Palette,
  QrCode,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ProfileView } from "@/components/ProfileView";
import { UsernameClaimForm } from "@/components/UsernameClaimForm";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPublicProfileByUsername } from "@/lib/profile";
import { THEME_LIST } from "@/lib/themes";
import type { PublicProfile } from "@/types";

export const dynamic = "force-dynamic";

const FALLBACK_PREVIEW: PublicProfile = {
  id: "preview",
  username: "demo",
  displayName: "Alex Rivera",
  bio: "Creador digital y diseñador de producto. Todos mis proyectos, redes y recursos en un solo enlace.",
  avatarUrl: "",
  avatarColor: "from-violet-500 to-fuchsia-500",
  backgroundImageUrl: "",
  qrImageUrl: "",
  themeId: "aurora",
  buttonStyle: "pill",
  verified: true,
  socials: [
    { platform: "instagram", url: "https://instagram.com" },
    { platform: "twitter", url: "https://x.com" },
    { platform: "youtube", url: "https://youtube.com" },
    { platform: "github", url: "https://github.com" },
  ],
  profileViews: 1284,
  links: [
    {
      id: "1",
      userId: "preview",
      title: "Mi Portafolio & Proyectos",
      subtitle: "Diseño web, apps y casos de estudio",
      url: "https://linnk.pro",
      icon: "🚀",
      featured: true,
      active: true,
      order: 0,
      clicks: 412,
      createdAt: "",
      updatedAt: "",
    },
    {
      id: "2",
      userId: "preview",
      title: "Canal de YouTube",
      subtitle: "Tutoriales semanales sobre producto",
      url: "https://youtube.com",
      icon: "🎥",
      featured: false,
      active: true,
      order: 1,
      clicks: 289,
      createdAt: "",
      updatedAt: "",
    },
    {
      id: "3",
      userId: "preview",
      title: "Newsletter Semanal",
      subtitle: "Ideas prácticas cada martes",
      url: "https://substack.com",
      icon: "💌",
      featured: false,
      active: true,
      order: 2,
      clicks: 176,
      createdAt: "",
      updatedAt: "",
    },
  ],
};

const FEATURES = [
  {
    icon: Zap,
    title: "URL corta y memorable",
    description:
      "Reclama tu dirección única linnk.pro/tu-nombre y compártela en Instagram, TikTok, WhatsApp o tarjetas.",
  },
  {
    icon: Palette,
    title: "Temas y estilos instantáneos",
    description:
      "8 temas curados, estilos de botón personalizables, foto de perfil o avatar degradado y enlaces destacados.",
  },
  {
    icon: BarChart3,
    title: "Analíticas de visitas y clics",
    description:
      "Descubre cuántas personas visitan tu perfil, qué enlaces reciben más clics y tu tasa de conversión (CTR).",
  },
  {
    icon: QrCode,
    title: "Código QR descargable",
    description:
      "Genera automáticamente un código QR en alta resolución listo para imprimir o compartir en eventos.",
  },
  {
    icon: Sparkles,
    title: "Vista previa móvil en vivo",
    description:
      "Edita tus enlaces y apariencia viendo exactamente cómo se verá tu página en tiempo real sin recargar.",
  },
  {
    icon: ShieldCheck,
    title: "Arquitectura lista para escalar",
    description:
      "Rápida, optimizada para SEO y preparada para conectar tu base de datos en producción en minutos.",
  },
];

export default async function HomePage() {
  const sessionUserId = await getSessionUserId();
  const hasActiveSession = sessionUserId
    ? Boolean(await db.findUserById(sessionUserId))
    : false;
  const demoProfile =
    (await getPublicProfileByUsername("demo")) ?? FALLBACK_PREVIEW;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Inicio linnk.pro">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#funciones" className="transition hover:text-slate-950">
              Funciones
            </a>
            <a href="#temas" className="transition hover:text-slate-950">
              Temas
            </a>
            <Link href="/demo" className="transition hover:text-slate-950">
              Ver Demo
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {hasActiveSession ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-600"
              >
                Ir a mi panel
                <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Iniciar sesión
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-600"
                >
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-violet-200/50 via-fuchsia-100/40 to-sky-100/40 blur-3xl"
        />

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3.5 py-1.5 text-xs font-semibold text-violet-700">
              <Sparkles size={14} />
              Tu identidad digital en un solo enlace
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              Todos tus enlaces en una{" "}
              <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-fuchsia-600 bg-clip-text text-transparent">
                URL profesional
              </span>
              .
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Crea tu página personalizada en <strong>linnk.pro</strong> para
              reunir tus redes sociales, tienda, portafolio, WhatsApp y
              proyectos. Sin código, con analíticas y código QR incluidos.
            </p>

            <div className="mt-8">
              <UsernameClaimForm />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
              <Link
                href="/demo"
                className="inline-flex items-center gap-1.5 font-semibold text-violet-700 transition hover:text-violet-900"
              >
                Explorar perfil de ejemplo (/demo)
                <ArrowRight size={15} />
              </Link>
              <span className="text-slate-300">•</span>
              <Link
                href="/login"
                className="font-medium text-slate-600 transition hover:text-slate-950"
              >
                Probar el editor con cuenta demo
              </Link>
            </div>
          </div>

          {/* Phone mockup preview */}
          <div className="flex justify-center lg:col-span-5">
            <div className="relative">
              <div className="absolute -inset-4 rounded-[3.2rem] bg-gradient-to-tr from-violet-500/20 via-fuchsia-500/20 to-sky-400/20 blur-2xl" />
              <div className="relative h-[580px] w-[300px] overflow-hidden rounded-[2.6rem] border-[8px] border-slate-950 bg-slate-950 shadow-2xl">
                <div className="mx-auto mt-2 mb-1 h-4 w-24 rounded-full bg-slate-900" />
                <div className="preview-scroll h-[542px] overflow-y-auto rounded-[2rem]">
                  <ProfileView profile={demoProfile} mode="preview" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="funciones"
        className="border-t border-slate-100 bg-slate-50/70 py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Todo lo que necesitas para compartir tu mundo
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Diseñado para creadores, negocios, freelancers y marcas que
              quieren convertir cada visita en acción.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Icon size={21} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Themes showcase */}
      <section id="temas" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950">
                Estilos que se adaptan a tu marca
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Cambia de tema en un clic desde tu panel de control.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-600 hover:text-violet-800"
            >
              Personalizar el mío
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {THEME_LIST.map((theme) => (
              <div
                key={theme.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-violet-300 hover:shadow-md"
              >
                <div
                  className="flex h-28 flex-col items-center justify-center gap-2 rounded-xl p-3"
                  style={{ background: theme.previewBg }}
                >
                  <div className="h-6 w-6 rounded-full bg-white/80 shadow-sm" />
                  <div className="h-2.5 w-24 rounded-full bg-white/85" />
                  <div className="h-2.5 w-20 rounded-full bg-white/60" />
                </div>
                <div className="mt-3 px-1">
                  <div className="text-sm font-bold text-slate-900">
                    {theme.name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {theme.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-slate-950 px-6 py-14 text-center text-white shadow-2xl sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Lanza tu página de enlaces hoy mismo
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
            Empieza gratis, personaliza tus enlaces en segundos y comparte una
            sola URL en todas tus redes.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-violet-100"
            >
              Crear mi linnk.pro gratis
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Ver ejemplo en vivo
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <BrandLogo size="sm" />
          <p>© {new Date().getFullYear()} linnk.pro — Todos tus enlaces en una sola URL.</p>
        </div>
      </footer>
    </div>
  );
}
