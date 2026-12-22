"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  Code2,
  Eye,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Tablet,
  TrendingUp,
} from "lucide-react";
import type {
  AnalyticsPeriod,
  DashboardProfile,
  PeriodAnalytics,
  ProfileAnalyticsSummary,
} from "@/types";

const EMPTY_PERIOD: PeriodAnalytics = {
  uniqueViews: 0,
  devices: { mobile: 0, desktop: 0, tablet: 0 },
  buckets: [],
};

const FALLBACK_SUMMARY: ProfileAnalyticsSummary = {
  totalUniqueDevices: 0,
  periods: {
    today: EMPTY_PERIOD,
    "7d": EMPTY_PERIOD,
    "30d": EMPTY_PERIOD,
    "1y": EMPTY_PERIOD,
  },
};

const PERIOD_OPTIONS: {
  id: AnalyticsPeriod;
  label: string;
  shortLabel: string;
  chartSubtitle: string;
}[] = [
  {
    id: "today",
    label: "Hoy",
    shortLabel: "Dispositivos hoy",
    chartSubtitle: "Dispositivos únicos por franja horaria de hoy",
  },
  {
    id: "7d",
    label: "Últimos 7 días",
    shortLabel: "Últimos 7 días",
    chartSubtitle: "Dispositivos únicos por día en la última semana",
  },
  {
    id: "30d",
    label: "Últimos 30 días",
    shortLabel: "Últimos 30 días",
    chartSubtitle: "Dispositivos únicos diarios en los últimos 30 días",
  },
  {
    id: "1y",
    label: "Último año",
    shortLabel: "Últimos 12 meses",
    chartSubtitle: "Dispositivos únicos por mes durante el último año",
  },
];

export function AnalyticsTab({ profile }: { profile: DashboardProfile }) {
  const [selectedPeriod, setSelectedPeriod] =
    useState<AnalyticsPeriod>("today");
  const [analytics, setAnalytics] = useState<ProfileAnalyticsSummary>(
    profile.analytics ?? FALLBACK_SUMMARY
  );
  const [loading, setLoading] = useState(false);

  const fetchLiveAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      let tz = "America/Bogota";
      try {
        tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz;
      } catch {
        // Fallback America/Bogota
      }
      const res = await fetch(
        `/api/analytics?tz=${encodeURIComponent(tz)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          analytics?: ProfileAnalyticsSummary;
        };
        if (data.analytics) {
          setAnalytics(data.analytics);
        }
      }
    } catch {
      // Mantener último estado disponible
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLiveAnalytics();
  }, [fetchLiveAnalytics]);

  const activePeriodMeta =
    PERIOD_OPTIONS.find((p) => p.id === selectedPeriod) ?? PERIOD_OPTIONS[0];
  const currentData = analytics.periods[selectedPeriod] ?? EMPTY_PERIOD;
  const maxBucketViews = Math.max(
    1,
    ...currentData.buckets.map((b) => b.views)
  );

  const totalDevicesInPeriod = Math.max(
    1,
    currentData.devices.mobile +
      currentData.devices.desktop +
      currentData.devices.tablet
  );

  const deviceRows = [
    {
      id: "mobile",
      label: "Celular",
      count: currentData.devices.mobile,
      icon: Smartphone,
    },
    {
      id: "desktop",
      label: "Computador",
      count: currentData.devices.desktop,
      icon: Monitor,
    },
    {
      id: "tablet",
      label: "Tablet",
      count: currentData.devices.tablet,
      icon: Tablet,
    },
  ];

  const totalClicks = profile.links.reduce((sum, l) => sum + l.clicks, 0);
  const totalUniqueAllTime = analytics.totalUniqueDevices;
  const ctr =
    totalUniqueAllTime > 0
      ? ((totalClicks / totalUniqueAllTime) * 100).toFixed(1)
      : "0.0";

  const sortedLinks = [...profile.links].sort((a, b) => b.clicks - a.clicks);
  const maxClicks = Math.max(1, ...sortedLinks.map((l) => l.clicks));
  const hasCustomHtml = Boolean((profile.customHtml || "").trim());

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Cabecera de analíticas por dispositivo único */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2 text-xs text-zinc-600">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-white">
            <Eye size={13} />
          </span>
          <span>
            <strong className="font-semibold text-zinc-950">
              Conteo único por dispositivo:
            </strong>{" "}
            cada celular o computador cuenta 1 sola vez (sin duplicar recargas).
          </span>
        </div>

        <button
          type="button"
          onClick={() => void fetchLiveAnalytics()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Actualizar
        </button>
      </div>

      {/* 4 Tarjetas seleccionables: Hoy | Últimos 7 días | Últimos 30 días | Último año */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        {PERIOD_OPTIONS.map((period) => {
          const isSelected = selectedPeriod === period.id;
          const periodViews = analytics.periods[period.id]?.uniqueViews ?? 0;

          return (
            <button
              key={period.id}
              type="button"
              onClick={() => setSelectedPeriod(period.id)}
              className={`group rounded-2xl border p-4 text-left transition active:scale-[0.99] cursor-pointer ${
                isSelected
                  ? "border-zinc-950 bg-zinc-950 text-white shadow-sm"
                  : "border-zinc-200 bg-white text-zinc-950 shadow-2xs hover:border-zinc-400"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    isSelected ? "text-zinc-300" : "text-zinc-500"
                  }`}
                >
                  {period.label}
                </span>
                <Calendar
                  size={14}
                  className={isSelected ? "text-zinc-400" : "text-zinc-400"}
                />
              </div>

              <div className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {periodViews.toLocaleString("es-ES")}
              </div>

              <p
                className={`mt-1 text-[11px] ${
                  isSelected ? "text-zinc-400" : "text-zinc-400"
                }`}
              >
                {periodViews === 1 ? "dispositivo único" : "dispositivos únicos"}
              </p>
            </button>
          );
        })}
      </div>

      {/* Gráfico de evolución del período seleccionado */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-zinc-950">
              Visitas — {activePeriodMeta.label}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              {activePeriodMeta.chartSubtitle}
            </p>
          </div>
          <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-bold text-zinc-900">
            {currentData.uniqueViews.toLocaleString("es-ES")}{" "}
            {currentData.uniqueViews === 1 ? "vista única" : "vistas únicas"}
          </span>
        </div>

        {currentData.buckets.length === 0 ? (
          <div className="mt-6 py-8 text-center text-xs text-zinc-400">
            Sin datos registrados todavía en este período.
          </div>
        ) : (
          <div className="mt-5">
            <div
              className={`flex h-36 items-end ${
                selectedPeriod === "30d" ? "gap-1" : "gap-2 sm:gap-3"
              }`}
            >
              {currentData.buckets.map((bucket, idx) => {
                const heightPct =
                  bucket.views > 0
                    ? Math.max(
                        10,
                        Math.round((bucket.views / maxBucketViews) * 100)
                      )
                    : 3;
                const showLabel =
                  selectedPeriod !== "30d" ||
                  idx === 0 ||
                  idx === currentData.buckets.length - 1 ||
                  idx % 5 === 0;

                return (
                  <div
                    key={`${bucket.label}-${idx}`}
                    className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                    title={`${bucket.label}: ${bucket.views} ${
                      bucket.views === 1 ? "dispositivo" : "dispositivos"
                    }`}
                  >
                    {bucket.views > 0 && selectedPeriod !== "30d" && (
                      <span className="mb-1 text-[10px] font-bold text-zinc-700">
                        {bucket.views}
                      </span>
                    )}
                    <div className="flex w-full flex-1 items-end">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-md transition-all duration-300 ${
                          bucket.views > 0
                            ? "bg-zinc-950 group-hover:bg-zinc-700"
                            : "bg-zinc-100"
                        }`}
                      />
                    </div>
                    <span
                      className={`mt-1.5 h-3.5 truncate text-[10px] font-medium text-zinc-400 ${
                        showLabel ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      {bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Desglose por tipo de dispositivo en el período seleccionado */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
        <h3 className="text-sm font-bold text-zinc-950">
          Dispositivos ({activePeriodMeta.label})
        </h3>
        <p className="mt-0.5 text-xs text-zinc-500">
          Desde qué tipo de dispositivo abrieron linnk.pro/{profile.username}.
        </p>

        <div className="mt-4 space-y-3">
          {deviceRows.map((row) => {
            const Icon = row.icon;
            const pct =
              currentData.uniqueViews > 0
                ? Math.round((row.count / totalDevicesInPeriod) * 100)
                : 0;

            return (
              <div key={row.id}>
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-zinc-800">
                    <Icon size={14} className="text-zinc-500" />
                    {row.label}
                  </span>
                  <span className="font-bold text-zinc-950">
                    {row.count.toLocaleString("es-ES")}{" "}
                    <span className="font-normal text-zinc-400">({pct}%)</span>
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-zinc-950 transition-all duration-300"
                    style={{ width: `${row.count > 0 ? Math.max(4, pct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Clics en enlaces estándar (o nota limpia si usa 100% Bloque HTML) */}
      {sortedLinks.length > 0 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Clics en botones</span>
                <MousePointerClick size={15} className="text-zinc-950" />
              </div>
              <div className="mt-1.5 text-2xl font-extrabold tracking-tight text-zinc-950">
                {totalClicks.toLocaleString("es-ES")}
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Conversión (CTR)</span>
                <TrendingUp size={15} className="text-zinc-700" />
              </div>
              <div className="mt-1.5 text-2xl font-extrabold tracking-tight text-zinc-950">
                {ctr}%
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
            <h3 className="text-sm font-bold text-zinc-950">
              Rendimiento por enlace
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Ordenado de mayor a menor cantidad de clics.
            </p>

            <div className="mt-4 space-y-3.5">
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
                        style={{
                          width: `${link.clicks > 0 ? Math.max(4, pct) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : hasCustomHtml ? (
        <div className="flex items-center gap-2.5 rounded-2xl border border-zinc-200 bg-white px-4 py-3.5 text-xs text-zinc-500 shadow-2xs">
          <Code2 size={16} className="shrink-0 text-zinc-950" />
          <span>
            Tu perfil usa <strong>Bloque HTML personalizado</strong>. Las
            tarjetas superiores registran automáticamente cada dispositivo único
            que abre <strong>linnk.pro/{profile.username}</strong>.
          </span>
        </div>
      ) : null}
    </div>
  );
}
