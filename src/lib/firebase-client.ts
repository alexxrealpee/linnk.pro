"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported as isAnalyticsSupported } from "firebase/analytics";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  type Auth,
} from "firebase/auth";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyAuNMewQkcPQu4kqbqudjB3Pw93IHVa_18",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "linnk-pro-a502c.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "linnk-pro-a502c",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "linnk-pro-a502c.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "464462572735",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:464462572735:web:e85460683639a20ea36a0a",
  measurementId:
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-XE99B33YV3",
};

let analyticsInitialized = false;

export function getFirebaseApp(): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

export function initFirebaseAnalytics(): void {
  if (typeof window === "undefined" || analyticsInitialized) return;
  analyticsInitialized = true;
  const app = getFirebaseApp();
  isAnalyticsSupported()
    .then((supported) => {
      if (supported) {
        getAnalytics(app);
      }
    })
    .catch(() => {
      // Ignorar en navegadores con bloqueadores de analíticas
    });
}

export interface FirebaseGoogleSignInResult {
  idToken: string;
  email: string;
  displayName: string;
  photoURL: string;
}

export async function signInWithGoogleFirebase(): Promise<FirebaseGoogleSignInResult | null> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  try {
    const credential = await signInWithPopup(auth, provider);
    const idToken = await credential.user.getIdToken(true);
    return {
      idToken,
      email: credential.user.email || "",
      displayName: credential.user.displayName || "",
      photoURL: credential.user.photoURL || "",
    };
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: string }).code)
        : "";

    if (
      code === "auth/popup-closed-by-user" ||
      code === "auth/cancelled-popup-request"
    ) {
      return null;
    }

    if (code === "auth/popup-blocked") {
      throw new Error(
        "Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes para este sitio e intenta de nuevo."
      );
    }

    if (code === "auth/unauthorized-domain") {
      throw new Error(
        "Este dominio aún no está autorizado en Firebase. Agrégalo en Firebase Console → Authentication → Settings → Dominios autorizados."
      );
    }

    if (code === "auth/operation-not-allowed") {
      throw new Error(
        "Activa el inicio de sesión con Google en Firebase Console → Authentication → Sign-in method → Google."
      );
    }

    throw new Error("No se pudo completar el inicio de sesión con Google.");
  }
}
