"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";
import { CONSENT_EVENT, readConsent } from "./consent";
import { staffVisitExcluded } from "./staff-visit";

const ATTRIBUTION_KEY = "gathering-co-attribution";
const LANDING_KEY = "gathering-co-landing";

/** The first page opened in this visit (this browser tab), sent with an enquiry so you can see which pages lead to enquiries. */
export function readLandingPath(): string | undefined {
  try {
    return window.sessionStorage.getItem(LANDING_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Which goal a click counts towards, if any. */
function goalFor(link: HTMLAnchorElement): string | null {
  const explicit = link.closest<HTMLElement>("[data-goal]")?.dataset.goal;
  if (explicit) return explicit;
  const href = link.getAttribute("href") ?? "";
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) return "whatsapp";
  if (href.startsWith("tel:")) return "call";
  if (href.startsWith("mailto:")) return "email";
  if (/^https:\/\/(cal\.com|calendly\.com|calendar\.app\.google|calendar\.google\.com)\//.test(href)) return "book-call";
  if (/^\/(start-a-project|contact)(\/|\?|#|$)/.test(href)) return "start-project";
  if (/#register$/.test(href) || /register/i.test(link.textContent ?? "") && href.includes("/events/")) return "register";
  if (/\.(pdf|docx?|pptx?|xlsx?)(\?|$)/i.test(href) || link.hasAttribute("download")) return "download";
  return null;
}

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
  const trackGoal = useMutation(api.site.trackGoal);
  const first = useRef(true);
  const config = useQuery(api.site.publicConfig, isConvexConfigured ? {} : "skip");
  const noticeOn = config?.cookieNoticeEnabled === true;
  const [allowed, setAllowed] = useState(false);

  // When cookie choices are on, count visits only after the visitor allows analytics.
  useEffect(() => {
    const update = () => setAllowed(config !== undefined && (!noticeOn || readConsent()?.analytics === true));
    update();
    window.addEventListener(CONSENT_EVENT, update);
    return () => window.removeEventListener(CONSENT_EVENT, update);
  }, [config, noticeOn]);

  // Count clicks on the things that matter: WhatsApp, call, email, booking, start a project, register, downloads.
  useEffect(() => {
    if (!isConvexConfigured || !allowed || navigator.doNotTrack === "1") return;
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link || staffVisitExcluded() || /^\/(admin|preview|sign-in|callback)/.test(window.location.pathname)) return;
      const goal = goalFor(link as HTMLAnchorElement);
      if (goal) void trackGoal({ goal, path: window.location.pathname, agent: navigator.userAgent.slice(0, 200) }).catch(() => undefined);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [trackGoal, allowed]);

  useEffect(() => {
    if (!isConvexConfigured || !allowed || !pathname || /^\/(admin|preview|sign-in|callback)/.test(pathname)) return;
    if (navigator.doNotTrack === "1" || staffVisitExcluded()) return;
    const params = new URLSearchParams(window.location.search);
    rememberAttribution(params);
    try {
      if (!window.sessionStorage.getItem(LANDING_KEY)) window.sessionStorage.setItem(LANDING_KEY, pathname.slice(0, 200));
    } catch { /* storage blocked */ }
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
  }, [pathname, track, allowed]);

  return null;
}
