import crypto from "crypto";
import type {
  AnalyticsBucket,
  AnalyticsPeriod,
  DeviceBreakdown,
  DeviceCategory,
  PeriodAnalytics,
  ProfileAnalyticsSummary,
} from "@/types";

export interface StoredVisitRow {
  deviceHash: string;
  deviceType: DeviceCategory;
  visitedAtMs: number;
}

const DEFAULT_TZ = "America/Bogota";

const SHORT_WEEKDAYS_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const SHORT_MONTHS_ES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

export function resolveSafeTimeZone(tz?: string | null): string {
  const candidate = (tz || "").trim();
  if (!candidate) return DEFAULT_TZ;
  try {
    Intl.DateTimeFormat("en-US", { timeZone: candidate });
    return candidate;
  } catch {
    return DEFAULT_TZ;
  }
}

export function formatDayInTimeZone(ms: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(ms));

  const y = parts.find((p) => p.type === "year")?.value || "1970";
  const m = parts.find((p) => p.type === "month")?.value || "01";
  const d = parts.find((p) => p.type === "day")?.value || "01";
  return `${y}-${m}-${d}`;
}

function getHourInTimeZone(ms: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const raw = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  return Number.isFinite(raw) ? raw % 24 : 0;
}

function shiftIsoDay(isoDay: string, deltaDays: number): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function shiftIsoMonth(isoMonth: string, deltaMonths: number): string {
  const [y, m] = isoMonth.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1 + deltaMonths, 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  return `${yy}-${mm}`;
}

function getIsoDayWeekdayLabel(isoDay: string): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return `${SHORT_WEEKDAYS_ES[dt.getUTCDay()]} ${d}`;
}

function getIsoDayShortDate(isoDay: string): string {
  const [, m, d] = isoDay.split("-");
  return `${Number(d)}/${Number(m)}`;
}

function getIsoMonthLabel(isoMonth: string): string {
  const [, m] = isoMonth.split("-").map(Number);
  return SHORT_MONTHS_ES[(m || 1) - 1] || isoMonth;
}

export function isBotUserAgent(ua: string): boolean {
  if (!ua) return true;
  return /bot|crawl|spider|slurp|facebookexternalhit|facebot|whatsapp|telegrambot|twitterbot|linkedinbot|discordbot|embedly|quora|pinterest|preview|headlesschrome|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|curl|wget|python-requests|axios|node-fetch|go-http-client/i.test(
    ua
  );
}

export function detectDeviceCategory(ua: string): DeviceCategory {
  if (!ua) return "mobile";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return "tablet";
  }
  if (
    /mobile|iphone|ipod|android|blackberry|iemobile|opera mini|instagram|fbav|fban|tiktok|musical_ly|snapchat|whatsapp/i.test(
      ua
    )
  ) {
    return "mobile";
  }
  return "desktop";
}

/**
 * Extrae una firma estable del hardware/OS a partir del User-Agent ignorando
 * tokens efímeros de WebViews (Instagram, TikTok, Facebook) para no duplicar
 * el mismo teléfono cuando cambia entre navegador y app social.
 */
export function buildStableHardwareSignature(
  ua: string,
  screenHint?: string
): string {
  const cleanScreen = (screenHint || "")
    .trim()
    .replace(/[^0-9x]/g, "")
    .slice(0, 16);

  let osModel = "unknown";
  const iphoneMatch = ua.match(/iPhone OS (\d+[_\d]*)/i);
  const ipadMatch = ua.match(/iPad;.*OS (\d+[_\d]*)/i);
  const androidMatch = ua.match(/Android (\d+(?:\.\d+)?)(?:;\s*([^;)]+))?/i);
  const macMatch = ua.match(/Mac OS X (\d+[_\d]*)/i);
  const winMatch = ua.match(/Windows NT (\d+\.\d+)/i);

  if (iphoneMatch) {
    osModel = `iphone:${iphoneMatch[1]}`;
  } else if (ipadMatch) {
    osModel = `ipad:${ipadMatch[1]}`;
  } else if (androidMatch) {
    const model = (androidMatch[2] || "")
      .replace(/\s*Build\/.*$/i, "")
      .trim()
      .toLowerCase();
    osModel = `android:${androidMatch[1]}:${model}`;
  } else if (winMatch) {
    osModel = `windows:${winMatch[1]}`;
  } else if (macMatch) {
    osModel = `mac:${macMatch[1]}`;
  } else {
    osModel = ua.slice(0, 60).toLowerCase();
  }

  return `${osModel}|${cleanScreen}`;
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function summarizeDevices(rows: StoredVisitRow[]): {
  uniqueViews: number;
  devices: DeviceBreakdown;
} {
  const seen = new Map<string, DeviceCategory>();
  for (const row of rows) {
    if (!seen.has(row.deviceHash)) {
      seen.set(row.deviceHash, row.deviceType);
    }
  }

  const devices: DeviceBreakdown = { mobile: 0, desktop: 0, tablet: 0 };
  for (const category of seen.values()) {
    if (category === "desktop") devices.desktop += 1;
    else if (category === "tablet") devices.tablet += 1;
    else devices.mobile += 1;
  }

  return {
    uniqueViews: seen.size,
    devices,
  };
}

export function createEmptyAnalyticsSummary(): ProfileAnalyticsSummary {
  const emptyPeriod = (): PeriodAnalytics => ({
    uniqueViews: 0,
    devices: { mobile: 0, desktop: 0, tablet: 0 },
    buckets: [],
  });
  return {
    totalUniqueDevices: 0,
    periods: {
      today: emptyPeriod(),
      "7d": emptyPeriod(),
      "30d": emptyPeriod(),
      "1y": emptyPeriod(),
    },
  };
}

export function computeAnalyticsFromVisits(
  rows: StoredVisitRow[],
  totalUniqueDevices: number,
  rawTimeZone?: string | null,
  nowMs = Date.now()
): ProfileAnalyticsSummary {
  const tz = resolveSafeTimeZone(rawTimeZone);
  const todayIso = formatDayInTimeZone(nowMs, tz);
  const start7dIso = shiftIsoDay(todayIso, -6);
  const start30dIso = shiftIsoDay(todayIso, -29);
  const start1yIso = shiftIsoDay(todayIso, -364);
  const currentMonthIso = todayIso.slice(0, 7);

  const enriched = rows.map((row) => {
    const localDay = formatDayInTimeZone(row.visitedAtMs, tz);
    return {
      ...row,
      localDay,
      localMonth: localDay.slice(0, 7),
      localHour: getHourInTimeZone(row.visitedAtMs, tz),
    };
  });

  // 1. HOY (bloques de 3 horas: 00h..21h)
  const todayRows = enriched.filter((r) => r.localDay === todayIso);
  const todaySummary = summarizeDevices(todayRows);
  const todayBuckets: AnalyticsBucket[] = [0, 3, 6, 9, 12, 15, 18, 21].map(
    (startHour) => {
      const bucketDevices = new Set<string>();
      for (const r of todayRows) {
        if (r.localHour >= startHour && r.localHour < startHour + 3) {
          bucketDevices.add(r.deviceHash);
        }
      }
      return {
        label: `${String(startHour).padStart(2, "0")}h`,
        views: bucketDevices.size,
      };
    }
  );

  // 2. ÚLTIMOS 7 DÍAS (7 barras diarias)
  const rows7d = enriched.filter(
    (r) => r.localDay >= start7dIso && r.localDay <= todayIso
  );
  const summary7d = summarizeDevices(rows7d);
  const buckets7d: AnalyticsBucket[] = [];
  for (let i = -6; i <= 0; i++) {
    const dayIso = shiftIsoDay(todayIso, i);
    const daySet = new Set<string>();
    for (const r of rows7d) {
      if (r.localDay === dayIso) daySet.add(r.deviceHash);
    }
    buckets7d.push({
      label: i === 0 ? "Hoy" : getIsoDayWeekdayLabel(dayIso),
      views: daySet.size,
    });
  }

  // 3. ÚLTIMOS 30 DÍAS (30 barras diarias)
  const rows30d = enriched.filter(
    (r) => r.localDay >= start30dIso && r.localDay <= todayIso
  );
  const summary30d = summarizeDevices(rows30d);
  const buckets30d: AnalyticsBucket[] = [];
  for (let i = -29; i <= 0; i++) {
    const dayIso = shiftIsoDay(todayIso, i);
    const daySet = new Set<string>();
    for (const r of rows30d) {
      if (r.localDay === dayIso) daySet.add(r.deviceHash);
    }
    buckets30d.push({
      label: getIsoDayShortDate(dayIso),
      views: daySet.size,
    });
  }

  // 4. ÚLTIMO AÑO (12 barras mensuales)
  const rows1y = enriched.filter(
    (r) => r.localDay >= start1yIso && r.localDay <= todayIso
  );
  const summary1y = summarizeDevices(rows1y);
  const buckets1y: AnalyticsBucket[] = [];
  for (let i = -11; i <= 0; i++) {
    const monthIso = shiftIsoMonth(currentMonthIso, i);
    const monthSet = new Set<string>();
    for (const r of rows1y) {
      if (r.localMonth === monthIso) monthSet.add(r.deviceHash);
    }
    buckets1y.push({
      label: getIsoMonthLabel(monthIso),
      views: monthSet.size,
    });
  }

  const periods: Record<AnalyticsPeriod, PeriodAnalytics> = {
    today: {
      ...todaySummary,
      buckets: todayBuckets,
    },
    "7d": {
      ...summary7d,
      buckets: buckets7d,
    },
    "30d": {
      ...summary30d,
      buckets: buckets30d,
    },
    "1y": {
      ...summary1y,
      buckets: buckets1y,
    },
  };

  return {
    totalUniqueDevices: Math.max(totalUniqueDevices, summary1y.uniqueViews),
    periods,
  };
}
