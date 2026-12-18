"use client";

/**
 * Sends problems on the public website to the CMS (Admin → Site health).
 * It uses the Convex site address so it still works when the app itself is
 * having trouble. Reporting must never break the page, so every step is guarded.
 */
function reportUrl() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) return null;
  return `${url.replace(/\/+$/, "").replace(/\.convex\.cloud$/, ".convex.site")}/errors/report`;
}

export function reportClientError(input: { message: string; stack?: string; source: string; digest?: string; path?: string }) {
  if (typeof window === "undefined") return;
  const target = reportUrl();
  if (!target) return;
  try {
    const body = JSON.stringify({
      path: (input.path ?? window.location.pathname).slice(0, 200),
      message: (input.message || "Unknown error").slice(0, 300),
      stack: input.stack?.slice(0, 1500),
      source: input.source,
      digest: input.digest?.slice(0, 80),
      userAgent: navigator.userAgent.slice(0, 200),
    });
    void fetch(target, { method: "POST", body, keepalive: true }).catch(() => undefined);
  } catch {
    // Reporting is best effort only.
  }
}
