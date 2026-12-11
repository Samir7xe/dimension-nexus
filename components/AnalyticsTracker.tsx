"use client";

import { useEffect } from "react";

export type AnalyticsEventName =
  | "PAGE_VIEW"
  | "PRODUCT_VIEW"
  | "SEARCH"
  | "PRODUCT_COMPARE"
  | "WISHLIST_ADD"
  | "WISHLIST_REMOVE"
  | "REVIEW_SUBMITTED"
  | "PRODUCT_REPORT"
  | "DOWNLOAD_PAGE_VIEW";

type AnalyticsTrackerProps = {
  eventName?: AnalyticsEventName;
  metadata?: Record<string, unknown>;
  enabled?: boolean;
};

function createId() {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch {
    // Use fallback below.
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
}

function getStoredId(
  storage: Storage,
  key: string
): string {
  try {
    let value = storage.getItem(key);

    if (!value) {
      value = createId();
      storage.setItem(key, value);
    }

    return value;
  } catch {
    return "";
  }
}

function getDeviceType(): "MOBILE" | "TABLET" | "DESKTOP" | "UNKNOWN" {
  if (typeof navigator === "undefined") {
    return "UNKNOWN";
  }

  const userAgent = navigator.userAgent || "";

  if (/iPad|Tablet|PlayBook|Silk/i.test(userAgent)) {
    return "TABLET";
  }

  if (
    /Android/i.test(userAgent) &&
    !/Mobile/i.test(userAgent)
  ) {
    return "TABLET";
  }

  if (
    /Android|iPhone|iPod|Mobile|Windows Phone/i.test(userAgent)
  ) {
    return "MOBILE";
  }

  return "DESKTOP";
}

function sendAnalyticsEvent(
  eventName: AnalyticsEventName,
  metadata?: Record<string, unknown>
) {
  if (typeof window === "undefined") return;

  const visitorId = getStoredId(
    window.localStorage,
    "dimension_nexus_visitor"
  );

  const sessionId = getStoredId(
    window.sessionStorage,
    "dimension_nexus_session"
  );

  const payload = {
    eventName,
    path: `${window.location.pathname}${window.location.search}`.slice(
      0,
      500
    ),
    visitorId: visitorId || null,
    sessionId: sessionId || null,
    deviceType: getDeviceType(),
    metadata: metadata || undefined,
  };

  const body = JSON.stringify(payload);

  try {
    if (
      typeof navigator.sendBeacon === "function" &&
      typeof Blob !== "undefined"
    ) {
      const beacon = new Blob([body], {
        type: "application/json",
      });

      const queued = navigator.sendBeacon(
        "/api/analytics",
        beacon
      );

      if (queued) return;
    }
  } catch {
    // Fall back to fetch.
  }

  void fetch("/api/analytics", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body,
    keepalive: true,
    credentials: "same-origin",
  }).catch(() => {
    // Analytics failures must not interrupt the page.
  });
}

export default function AnalyticsTracker({
  eventName = "PAGE_VIEW",
  metadata,
  enabled = true,
}: AnalyticsTrackerProps) {
  useEffect(() => {
    if (!enabled) return;

    sendAnalyticsEvent(eventName, metadata);
  }, [eventName, enabled, metadata]);

  return null;
}

export function trackAnalyticsEvent(
  eventName: AnalyticsEventName,
  metadata?: Record<string, unknown>
) {
  sendAnalyticsEvent(eventName, metadata);
}
