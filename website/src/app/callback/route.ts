import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { handleAuth } from "@workos-inc/authkit-nextjs";
import { isWorkOSConfigured, requestOrigin } from "../workos-config";

export async function GET(request: NextRequest) {
  const origin = requestOrigin(request.headers, request.url);

  if (
    !isWorkOSConfigured() ||
    !request.nextUrl.searchParams.get("code") ||
    !request.nextUrl.searchParams.get("state")
  ) {
    const error = request.nextUrl.searchParams.get("error");
    const target = new URL("/admin", origin);
    if (error) target.searchParams.set("auth_error", error.slice(0, 60));
    return NextResponse.redirect(target);
  }

  try {
    return await handleAuth({
      baseURL: origin,
      onError: ({ error }) => {
        console.error("[cms-auth] WorkOS callback failed.", error);
        return NextResponse.redirect(new URL("/admin?auth_error=callback", origin));
      },
    })(request);
  } catch (error) {
    console.error("[cms-auth] WorkOS callback failed.", error);
    return NextResponse.redirect(new URL("/admin?auth_error=callback", origin));
  }
}
