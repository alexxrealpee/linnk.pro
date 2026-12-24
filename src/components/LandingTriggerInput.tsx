"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Code2, Loader2, MessageSquare } from "lucide-react";
import { BrandMark } from "@/components/BrandLogo";

export function LandingTriggerInput({signedIn = false}: {signedIn?: boolean}) {
  const chatUrl = signedIn ? "/dashboard?tab=ia" : "/chat";
  const htmlUrl = signedIn ? "/dashboard?tab=html" : "/chat?mode=html";
  const router = useRouter();
  const [navigating, setNavigating] = useState(false);

  useEffect(() => {
    router.prefetch(chatUrl);
    router.prefetch(htmlUrl);
  }, [router, chatUrl, htmlUrl]);

  function goToChat() {
    if (navigating) return;
    setNavigating(true);
    router.push(chatUrl);
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div
        role="button"
        tabIndex={0}
        onClick={goToChat}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            goToChat();
          }
        }}
        aria-label="Empezar a diseñar tu Linnk.Pro en el chat"
        className="group flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-zinc-950 bg-white p-2.5 pl-4 text-left transition hover:bg-zinc-50 cursor-text"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <BrandMark size={18} className="text-zinc-950" />
          <input
            type="text"
            readOnly
            onFocus={goToChat}
            onClick={goToChat}
            placeholder={signedIn ? "Rediseña tu tarjeta" : "Crea tu tarjeta"}
            className="w-full bg-transparent py-2 text-sm text-zinc-950 outline-none placeholder:text-zinc-400 sm:text-base cursor-text"
          />
        </div>

        <span className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-xs font-semibold text-white transition group-hover:bg-zinc-800 sm:px-5 sm:text-sm cursor-pointer">
          {navigating ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              Abriendo...
            </>
          ) : (
            <>
              Empezar
              <ArrowRight size={15} />
            </>
          )}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-zinc-500">
        <Link
          href={chatUrl}
          className="inline-flex items-center gap-1.5 font-medium text-zinc-900 transition hover:underline underline-offset-4"
        >
          <MessageSquare size={13} />
          Diseñar por chat con IA
        </Link>
        <span className="text-zinc-300">·</span>
        <Link
          href={htmlUrl}
          className="inline-flex items-center gap-1.5 font-medium text-zinc-900 transition hover:underline underline-offset-4"
        >
          <Code2 size={14} />
          Usar mi HTML
        </Link>
      </div>
    </div>
  );
}
