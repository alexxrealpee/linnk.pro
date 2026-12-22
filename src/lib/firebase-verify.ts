import crypto from "crypto";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

export const FIREBASE_PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || "linnk-pro-a502c";

interface CachedCerts {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CachedCerts | null = null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (certCache && certCache.expiresAt > Date.now()) {
    return certCache.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("No se pudieron obtener los certificados públicos de Firebase.");
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  certCache = {
    certs,
    expiresAt: Date.now() + Math.max(300, maxAgeSec - 60) * 1000,
  };

  return certs;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string;
}

interface FirebaseJwtHeader {
  alg?: string;
  kid?: string;
}

interface FirebaseJwtPayload {
  iss?: string;
  aud?: string;
  sub?: string;
  iat?: number;
  exp?: number;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

/**
 * Verifica criptográficamente un Firebase ID Token (RS256) contra los certificados
 * oficiales X.509 de Google para el proyecto `linnk-pro-a502c`.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseUser> {
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Token de Firebase con formato inválido.");
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;

  let header: FirebaseJwtHeader;
  let payload: FirebaseJwtPayload;
  try {
    header = JSON.parse(
      Buffer.from(encodedHeader, "base64url").toString("utf8")
    ) as FirebaseJwtHeader;
    payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as FirebaseJwtPayload;
  } catch {
    throw new Error("No se pudo decodificar el token de Firebase.");
  }

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Algoritmo o identificador de clave inválido en token Firebase.");
  }

  const certs = await getGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error("Clave pública de Firebase no reconocida.");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${encodedHeader}.${encodedPayload}`);
  verifier.end();

  const signatureValid = verifier.verify(
    certPem,
    Buffer.from(encodedSignature, "base64url")
  );
  if (!signatureValid) {
    throw new Error("Firma criptográfica de Firebase inválida.");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error("El token no pertenece a este proyecto de Firebase.");
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error("Emisor del token de Firebase inválido.");
  }
  if (!payload.sub || typeof payload.sub !== "string") {
    throw new Error("UID de usuario inválido en el token de Firebase.");
  }
  if (typeof payload.exp !== "number" || payload.exp <= nowSec - 30) {
    throw new Error("La sesión de Google ha expirado. Vuelve a intentarlo.");
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 120) {
    throw new Error("Fecha de emisión inválida en el token de Firebase.");
  }

  const email = payload.email?.trim().toLowerCase() || "";
  if (!email) {
    throw new Error("La cuenta de Google no proporcionó un correo electrónico.");
  }

  return {
    uid: payload.sub,
    email,
    emailVerified: payload.email_verified !== false,
    name: (payload.name || email.split("@")[0] || "Usuario").trim(),
    picture: (payload.picture || "").trim(),
  };
}
