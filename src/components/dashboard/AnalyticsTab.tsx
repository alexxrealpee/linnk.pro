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
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Visitas al perfil</span>
            <Eye size={16} className="text-violet-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
            {views.toLocaleString("es-ES")}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Acumulado en linnk.pro/{profile.username}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Clics en enlaces</span>
            <MousePointerClick size={16} className="text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
            {totalClicks.toLocaleString("es-ES")}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            En {profile.links.length} enlace{profile.links.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Conversión (CTR)</span>
            <TrendingUp size={16} className="text-sky-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
            {ctr}%
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Relación clics / visitas
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900">
          Rendimiento por enlace
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Ordenado de mayor a menor cantidad de clics.
        </p>

        {sortedLinks.length === 0 ? (
          <p className="mt-6 text-center text-xs text-slate-400">
            Agrega enlaces para empezar a medir clics.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {sortedLinks.map((link) => {
              const pct = Math.round((link.clicks / maxClicks) * 100);
              return (
                <div key={link.id}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span>{link.icon || "🔗"}</span>
                      <span className="truncate font-semibold text-slate-800">
                        {link.title}
                      </span>
                      {!link.active && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                          Oculto
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-bold text-slate-900">
                      {link.clicks} clics
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 transition-all duration-500"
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
