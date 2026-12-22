import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 text-center text-zinc-950">
        <Link href="/" className="mb-8">
          <BrandLogo size="md" />
        </Link>

        <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-7">
          <h1 className="text-xl font-semibold text-zinc-950">
            {valid
              ? `linnk.pro/${clean} está libre`
              : "Perfil no encontrado"}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-500">
            {valid
              ? "Esta dirección aún no ha sido reclamada. Créala en segundos desde el chat."
              : "Esta página no existe o la dirección no es válida."}
          </p>

          <div className="mt-6 flex flex-col gap-2">
            {valid && (
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
              >
                Crear linnk.pro/{clean}
                <ArrowRight size={14} />
              </Link>
            )}
            <Link
              href="/"
              className="rounded-xl border border-zinc-200 px-5 py-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Ir al inicio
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
