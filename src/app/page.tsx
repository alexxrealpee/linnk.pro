import { Suspense } from "react";
import { ChatBuilderHome } from "@/components/ChatBuilderHome";
import {
  getGooglePendingPayload,
  getSessionUserId,
  isGoogleAuthConfigured,
} from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const sessionUserId = await getSessionUserId();
  const user = sessionUserId ? await db.findUserById(sessionUserId) : null;
  const googlePending = await getGooglePendingPayload();

  return (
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
  );
}
