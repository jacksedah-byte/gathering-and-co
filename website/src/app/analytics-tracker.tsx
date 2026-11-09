"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";

const ATTRIBUTION_KEY = "gathering-co-attribution";

type Attribution = { utmSource?: string; utmMedium?: string; utmCampaign?: string };

/** The campaign that brought this visitor, kept for this browser tab only. */
export function readAttribution(): Attribution {
  try {
    return JSON.parse(window.sessionStorage.getItem(ATTRIBUTION_KEY) ?? "{}") as Attribution;
  } catch {
    return {};
  }
}

function rememberAttribution(params: URLSearchParams) {
  const value: Attribution = {
    utmSource: params.get("utm_source")?.slice(0, 80) || undefined,
    utmMedium: params.get("utm_medium")?.slice(0, 80) || undefined,
    utmCampaign: params.get("utm_campaign")?.slice(0, 120) || undefined,
  };
  if (!value.utmSource) return;
  try {
    window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(value));
  } catch {
    // Storage can be blocked; attribution is a nice-to-have.
  }
}

/**
 * Counts page views anonymously: no cookies, no IP addresses, no visitor IDs.
 * Only the path, the referring site and any campaign tag are recorded.
 */
export default function AnalyticsTracker() {
  const pathname = usePathname();
  const track = useMutation(api.site.trackView);
  const first = useRef(true);

  useEffect(() => {
    if (!isConvexConfigured || !pathname || /^\/(admin|preview|sign-in|callback)/.test(pathname)) return;
    if (navigator.doNotTrack === "1") return;
    const params = new URLSearchParams(window.location.search);
    rememberAttribution(params);
    const referrer = first.current ? document.referrer || undefined : undefined;
    first.current = false;
    const timer = window.setTimeout(() => {
      void track({
        path: pathname,
        referrer,
        utmSource: params.get("utm_source") ?? undefined,
        host: window.location.host,
        agent: navigator.userAgent.slice(0, 200),
      }).catch(() => undefined);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [pathname, track]);

  return null;
}
