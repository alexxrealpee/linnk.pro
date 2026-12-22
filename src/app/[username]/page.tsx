import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ProfileView } from "@/components/ProfileView";
import { db } from "@/lib/db";
import { getPublicProfileByUsername } from "@/lib/profile";
import { isValidUsername, normalizeUsername } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PublicProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: PublicProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  const clean = normalizeUsername(username);
  const profile = await getPublicProfileByUsername(clean);

  if (!profile) {
    return {
      title: `linnk.pro/${clean || username} está disponible`,
      description: `Reclama la URL linnk.pro/${clean || username} y reúne todos tus enlaces en un solo lugar.`,
    };
  }

  return {
    title: `${profile.displayName} (@${profile.username})`,
    description:
      profile.bio || `Encuentra todos los enlaces oficiales de ${profile.displayName}.`,
    openGraph: {
      title: `${profile.displayName} | linnk.pro`,
      description:
        profile.bio || `Todos los enlaces de ${profile.displayName} en linnk.pro/${profile.username}`,
    },
  };
}

export default async function PublicProfilePage({
  params,
}: PublicProfilePageProps) {
  const { username } = await params;
  const clean = normalizeUsername(username);
  const profile = await getPublicProfileByUsername(clean);

  if (!profile) {
    const valid = isValidUsername(clean).valid;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <Link href="/" className="mb-8">
          <BrandLogo size="lg" />
        </Link>

        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
            <Sparkles size={22} />
          </div>
          <h1 className="text-2xl font-bold text-slate-950">
            {valid
              ? `linnk.pro/${clean} está libre`
              : "Perfil no encontrado"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {valid
              ? "Nadie ha reclamado todavía esta dirección. ¡Puedes crearla ahora mismo gratis!"
              : "Esta página no existe o la dirección no es válida."}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            {valid && (
              <Link
                href={`/register?username=${encodeURIComponent(clean)}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-600"
              >
                Reclamar linnk.pro/{clean}
                <ArrowRight size={16} />
              </Link>
            )}
            <Link
              href="/"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Volver al inicio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Registrar visita real al perfil (ignorando prefetches de Next.js)
  const reqHeaders = await headers();
  const isPrefetch =
    reqHeaders.get("next-router-prefetch") === "1" ||
    reqHeaders.get("purpose") === "prefetch";

  if (!isPrefetch) {
    await db.incrementProfileViews(profile.id);
  }

  return <ProfileView profile={profile} mode="public" />;
}
