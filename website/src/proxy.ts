import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { authkitProxy } from "@workos-inc/authkit-nextjs";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api";
import { callbackUrlFor, isWorkOSConfigured } from "./app/workos-config";

type Redirect = { from: string; to: string; permanent: boolean };

let redirectCache: { at: number; rows: Map<string, Redirect> } | null = null;
const REDIRECT_TTL_MS = 60_000;

/** Redirects managed in the CMS, refreshed at most once a minute per server. */
async function redirects(): Promise<Map<string, Redirect>> {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) return new Map();
  if (redirectCache && Date.now() - redirectCache.at < REDIRECT_TTL_MS) return redirectCache.rows;
  try {
    const rows = await new ConvexHttpClient(url).query(api.site.publicRedirects, {});
    redirectCache = { at: Date.now(), rows: new Map(rows.map((row) => [row.from, row])) };
  } catch {
    redirectCache = { at: Date.now(), rows: redirectCache?.rows ?? new Map() };
  }
  return redirectCache.rows;
}

function isAuthPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/sign-in" || pathname === "/callback";
}

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  if (isAuthPath(pathname)) {
    if (!isWorkOSConfigured()) return NextResponse.next();
    const redirectUri = callbackUrlFor(request.headers, request.url);
    return authkitProxy({ eagerAuth: true, redirectUri })(request, event);
  }

  const key = (pathname.replace(/\/+$/, "") || "/").toLowerCase();
  const match = (await redirects()).get(key);
  if (match) {
    const url = process.env.NEXT_PUBLIC_CONVEX_URL;
    if (url) event.waitUntil(new ConvexHttpClient(url).mutation(api.site.recordRedirectHit, { from: key }).catch(() => undefined));
    const target = match.to.startsWith("/") ? new URL(match.to, request.url) : new URL(match.to);
    return NextResponse.redirect(target, match.permanent ? 308 : 307);
  }
  return NextResponse.next();
}

// Pages only: skip Next.js internals, API routes and files with an extension.
export const config = {
  matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]{2,5}$).*)"],
};
