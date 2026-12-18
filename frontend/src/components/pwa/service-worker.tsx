"use client";

import { useEffect } from "react";

/** Registers /sw.js so the app can be installed and has an offline page. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Installing is optional; the app works the same without it.
    });
  }, []);

  return null;
}
