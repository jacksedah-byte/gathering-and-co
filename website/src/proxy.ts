import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { authkitProxy } from "@workos-inc/authkit-nextjs";
import { callbackUrlFor, isWorkOSConfigured } from "./app/workos-config";

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!isWorkOSConfigured()) return NextResponse.next();
  const redirectUri = callbackUrlFor(request.headers, request.url);
  return authkitProxy({ eagerAuth: true, redirectUri })(request, event);
}

// Only the CMS and its sign-in routes need a WorkOS session. Keeping the public
// site out of the proxy lets those pages stay prerendered and fast.
export const config = {
  matcher: ["/admin", "/admin/:path*", "/sign-in", "/callback"],
};
