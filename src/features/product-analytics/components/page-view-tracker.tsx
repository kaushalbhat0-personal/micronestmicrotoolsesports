"use client";

import { useEffect, useRef } from "react";
import { trackProductEvent } from "../client/track";
import type { AnalyticsEventName } from "../domain/taxonomy";

/** Fires once per mount after consented clients reach a meaningful page success. */
export function PageViewTracker({
  eventName,
  properties,
}: {
  eventName: AnalyticsEventName;
  properties?: Record<string, string | number | boolean>;
}) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) {
      return;
    }
    fired.current = true;
    void trackProductEvent({
      eventName,
      ...(properties ? { properties } : {}),
    });
  }, [eventName, properties]);
  return null;
}
