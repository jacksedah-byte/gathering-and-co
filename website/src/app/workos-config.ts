/**
 * WorkOS AuthKit configuration helpers.
 *
 * The redirect URI is derived from the domain the request actually arrived on,
 * so the same build works on localhost, Vercel preview URLs and the production
 * domain. Each of those origins must still be listed under Redirects in the
 * WorkOS dashboard as `<origin>/callback`.
 *
 * NEXT_PUBLIC_WORKOS_REDIRECT_URI is optional. It is only honoured when its host
 * matches the current request, so a stale value (for example an old sandbox URL)
 * can no longer send sign-ins to an address that does not exist.
 */

export function isWorkOSConfigured() {
  return Boolean(
    process.env.WORKOS_CLIENT_ID &&
      process.env.WORKOS_API_KEY &&
      process.env.WORKOS_COOKIE_PASSWORD &&
      process.env.WORKOS_COOKIE_PASSWORD.length >= 32,
  );
}

type HeaderSource = { get(name: string): string | null };

export function requestOrigin(headers: HeaderSource, fallbackUrl: string) {
  const fallback = new URL(fallbackUrl);
  const host = (headers.get("x-forwarded-host") ?? headers.get("host") ?? fallback.host)
    .split(",")[0]
    .trim();
  const forwardedProto = headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
  const proto = forwardedProto || (isLocal ? fallback.protocol.replace(":", "") : "https");
  return `${proto}://${host}`;
}

export function callbackUrlFor(headers: HeaderSource, fallbackUrl: string) {
  const origin = requestOrigin(headers, fallbackUrl);
  const configured = process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI;
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.origin === origin) return url.toString();
    } catch {
      // Ignore a malformed value and fall back to the request origin.
    }
  }
  return `${origin}/callback`;
}
