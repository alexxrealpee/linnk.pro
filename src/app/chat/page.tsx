import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatBuilderHome } from "@/components/ChatBuilderHome";
import {
  getGooglePendingPayload,
  getSessionUserId,
  isGoogleAuthConfigured,
} from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Diseñar tarjeta digital — Chat & Bloque HTML",
  description:
    "Diseña tu tarjeta digital y biografía en Linnk.Pro conversando con el asistente o pegando tu propio bloque HTML.",
};

export default async function ChatStudioPage() {
  const sessionUserId = await getSessionUserId();
  const user = sessionUserId ? await db.findUserById(sessionUserId) : null;
  const googlePending = await getGooglePendingPayload();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-xs text-zinc-400">
          Cargando estudio...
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
  );
}
