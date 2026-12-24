import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  clearGooglePendingCookie,
  clearOAuthStateCookie,
  getOAuthStatePayload,
  getRequestOrigin,
  hashPassword,
  setGooglePendingCookie,
  setSessionCookie,
} from "@/lib/auth";
import { db } from "@/lib/db";
import {
  isValidAvatarUrl,
  isValidUsername,
  normalizeUsername,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

async function pickAvailableUsername(
  email: string,
  name: string
): Promise<string> {
  const emailPrefix = email.split("@")[0] || "";
  const candidates = [
    normalizeUsername(emailPrefix),
    normalizeUsername(name.replace(/\s+/g, "")),
    normalizeUsername(name.replace(/\s+/g, "-")),
  ].filter((c) => c.length >= 3);

  const base = (candidates[0] || "usuario").slice(0, 22);
  if (isValidUsername(base).valid && (await db.isUsernameAvailable(base))) {
    return base;
  }

  for (let i = 1; i <= 25; i++) {
    const attempt = `${base}${i}`.slice(0, 30);
    if (
      isValidUsername(attempt).valid &&
      (await db.isUsernameAvailable(attempt))
    ) {
      return attempt;
    }
  }

  return `user-${crypto.randomBytes(3).toString("hex")}`;
}

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");

  const storedState = await getOAuthStatePayload();
  await clearOAuthStateCookie();

  const intent = storedState?.intent ?? "login";
  const errorRedirect = (reason: string) =>
    NextResponse.redirect(
      intent === "publish"
        ? `${origin}/chat?authError=${encodeURIComponent(reason)}`
        : `${origin}/login?error=${encodeURIComponent(reason)}`
    );

  if (oauthError) {
    return errorRedirect("google_cancelled");
  }

  if (!code || !state || !storedState || state !== storedState.state) {
    return errorRedirect("google_invalid_state");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return errorRedirect("google_not_configured");
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: storedState.redirectUri,
        grant_type: "authorization_code",
      }).toString(),
    });

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenData.access_token) {
      return errorRedirect("google_token_failed");
    }

    const userRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );

    const googleUser = (await userRes.json()) as GoogleUserInfo;
    const email = googleUser.email?.trim().toLowerCase();
    if (!userRes.ok || !email || googleUser.email_verified === false) {
      return errorRedirect("google_email_unverified");
    }

    const displayName = (googleUser.name?.trim() || email.split("@")[0]).slice(
      0,
      60
    );
    const picture =
      googleUser.picture && isValidAvatarUrl(googleUser.picture)
        ? googleUser.picture
        : "";

    const existingUser = await db.findUserByEmail(email);

    if (intent === "publish") {
      if (existingUser) {
        await clearGooglePendingCookie();
        await setSessionCookie(existingUser.id);
        return NextResponse.redirect(`${origin}/dashboard`);
      } else {
        await setGooglePendingCookie({
          email,
          name: displayName,
          picture,
          sub: googleUser.sub || "",
        });
      }
      return NextResponse.redirect(`${origin}/chat?completePublish=1`);
    }

    // Flujo de login directo (/login o /register)
    if (existingUser) {
      await clearGooglePendingCookie();
      await setSessionCookie(existingUser.id);
      return NextResponse.redirect(`${origin}/dashboard`);
    }

    const username = await pickAvailableUsername(email, displayName);
    const randomPass = hashPassword(crypto.randomBytes(18).toString("base64url"));
    const created = await db.importUserProfile({
      email,
      passwordHash: randomPass,
      username,
      displayName: displayName.length >= 2 ? displayName : username,
      bio: "",
      avatarUrl: picture,
      avatarColor: "bg-zinc-950",
      backgroundImageUrl: "",
      qrImageUrl: "",
      themeId: "minimal",
      buttonStyle: "rounded",
      socials: [],
      links: [],
      mode: "create",
    });

    await clearGooglePendingCookie();
    await setSessionCookie(created.user.id);
    return NextResponse.redirect(`${origin}/dashboard`);
  } catch (err) {
    console.error("[google callback] Unexpected error:", err);
    return errorRedirect("google_auth_error");
  }
}
