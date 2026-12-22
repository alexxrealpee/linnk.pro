"use client";

import { useEffect } from "react";
import { initFirebaseAnalytics } from "@/lib/firebase-client";

export function FirebaseAnalyticsInit() {
  useEffect(() => {
    initFirebaseAnalytics();
  }, []);

  return null;
}
