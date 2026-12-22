"use client";

import { useEffect } from "react";

const STORAGE_KEY = "linnk_device_token_v1";
const CLIENT_COOKIE_KEY = "linnk_cdid";

function readClientCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${name}=([^;]+)`)
  );
  return match ? decodeURIComponent(match[1]) : "";
}

function writeClientCookie(name: string, value: string): void {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 400;
  document.cookie = `${name}=${encodeURIComponent(
    value
  )}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function getOrCreateDeviceToken(): string {
  let token = "";
  try {
    token = window.localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    // Ignorar si WebView restringe localStorage
  }

  if (!token) {
    token = readClientCookie(CLIENT_COOKIE_KEY);
  }

  if (!token || token.length < 16) {
    const rand =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID().replace(/-/g, "")
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
    token = `dv_${rand}`;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, token);
  } catch {
    // Ignorar
  }
  writeClientCookie(CLIENT_COOKIE_KEY, token);
  return token;
}

export function ProfileVisitTracker({ profileId }: { profileId: string }) {
  useEffect(() => {
    if (!profileId || typeof window === "undefined") return;
    if (navigator.webdriver) return;

    const deviceToken = getOrCreateDeviceToken();
    const screen =
      typeof window.screen !== "undefined"
        ? `${window.screen.width}x${window.screen.height}`
        : "";
    let tz = "America/Bogota";
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz;
    } catch {
      // Fallback America/Bogota
    }

    const payload = JSON.stringify({
      profileId,
      deviceToken,
      screen,
      tz,
    });

    fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }, [profileId]);

  return null;
}
