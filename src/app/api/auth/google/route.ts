import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  getRequestOrigin,
  isGoogleAuthConfigured,
  setOAuthStateCookie,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const intent = searchParams.get("intent") === "publish" ? "publish" : "login";
  const origin = getRequestOrigin(request);

  if (!isGoogleAuthConfigured()) {
    const fallbackUrl =
      intent === "publish"
        ? `${origin}/?authError=google_not_configured`
        : `${origin}/login?error=google_not_configured`;
    return NextResponse.redirect(fallbackUrl);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const redirectUri = `${origin}/api/auth/google/callback`;
  const state = crypto.randomBytes(24).toString("hex");

  await setOAuthStateCookie({
    state,
    intent,
    redirectUri,
  });

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", clientId);
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("state", state);
  googleAuthUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(googleAuthUrl.toString());
}
