"use client";

import { Eye, MousePointerClick, TrendingUp } from "lucide-react";
import type { DashboardProfile } from "@/types";

export function AnalyticsTab({ profile }: { profile: DashboardProfile }) {
  const totalClicks = profile.links.reduce((sum, l) => sum + l.clicks, 0);
  const views = profile.profileViews;
  const ctr = views > 0 ? ((totalClicks / views) * 100).toFixed(1) : "0.0";

  const sortedLinks = [...profile.links].sort((a, b) => b.clicks - a.clicks);
  const maxClicks = Math.max(1, ...sortedLinks.map((l) => l.clicks));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 sm:text-xs">
            <span>Visitas</span>
            <Eye size={15} className="text-zinc-400" />
          </div>
          <div className="mt-1.5 text-xl font-extrabold tracking-tight text-zinc-950 sm:mt-2 sm:text-3xl">
            {views.toLocaleString("es-ES")}
          </div>
          <p className="mt-0.5 hidden truncate text-xs text-zinc-400 sm:block">
            Acumulado en linnk.pro/{profile.username}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 sm:text-xs">
            <span>Clics</span>
            <MousePointerClick size={15} className="text-zinc-950" />
          </div>
          <div className="mt-1.5 text-xl font-extrabold tracking-tight text-zinc-950 sm:mt-2 sm:text-3xl">
            {totalClicks.toLocaleString("es-ES")}
          </div>
          <p className="mt-0.5 hidden text-xs text-zinc-400 sm:block">
            En {profile.links.length} enlace{profile.links.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 sm:text-xs">
            <span>CTR</span>
            <TrendingUp size={15} className="text-zinc-700" />
          </div>
          <div className="mt-1.5 text-xl font-extrabold tracking-tight text-zinc-950 sm:mt-2 sm:text-3xl">
            {ctr}%
          </div>
          <p className="mt-0.5 hidden text-xs text-zinc-400 sm:block">
            Relación clics / visitas
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
        <h3 className="text-sm font-bold text-zinc-950">
          Rendimiento por enlace
        </h3>
        <p className="mt-0.5 text-xs text-zinc-500">
          Ordenado de mayor a menor cantidad de clics.
        </p>

        {sortedLinks.length === 0 ? (
          <p className="mt-6 text-center text-xs text-zinc-400">
            Agrega enlaces para empezar a medir clics.
          </p>
        ) : (
          <div className="mt-4 space-y-3.5 sm:mt-5 sm:space-y-4">
            {sortedLinks.map((link) => {
              const pct = Math.round((link.clicks / maxClicks) * 100);
              return (
                <div key={link.id}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span>{link.icon || "🔗"}</span>
                      <span className="truncate font-semibold text-zinc-800">
                        {link.title}
                      </span>
                      {!link.active && (
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-500">
                          Oculto
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-bold text-zinc-950">
                      {link.clicks} clics
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-zinc-950 transition-all duration-500"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
