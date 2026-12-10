"use client";

import { useEffect, useRef } from "react";
import { trafficSource } from "@/lib/traffic-source";

// Privacy-friendly visit counter: no cookies, no personal data, nothing stored in the browser but
// the traffic source for this tab (sessionStorage), so a later booking knows where the visitor came from.

const KEY = "nv-source";

export function getTrafficSource(): string {
  try {
    return sessionStorage.getItem(KEY) || "direct";
  } catch {
    return "direct";
  }
}

export function trackEvent(name: "page_view" | "chat_open", locale: string) {
  const body = JSON.stringify({ name, path: location.pathname, locale, source: getTrafficSource() });
  if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
    fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
  }
}

export function Tracker({ locale }: { locale: string }) {
  const sent = useRef(""); // React runs effects twice in development: count each page once
  useEffect(() => {
    if (sent.current === locale) return;
    sent.current = locale;
    try {
      if (!sessionStorage.getItem(KEY)) {
        const utm = new URLSearchParams(location.search).get("utm_source");
        sessionStorage.setItem(KEY, trafficSource(document.referrer, utm, location.hostname));
      }
    } catch {
      /* storage blocked: source stays "direct" */
    }
    trackEvent("page_view", locale);
  }, [locale]);
  return null;
}
