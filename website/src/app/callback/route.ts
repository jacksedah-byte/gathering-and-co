import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { handleAuth } from "@workos-inc/authkit-nextjs";

const appOrigin = process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI
  ? new URL(process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI).origin
  : undefined;
const callback = handleAuth({ baseURL: appOrigin });

export async function GET(request: NextRequest) {
  if (
    !process.env.WORKOS_CLIENT_ID ||
    !process.env.WORKOS_COOKIE_PASSWORD ||
    !request.nextUrl.searchParams.get("code") ||
    !request.nextUrl.searchParams.get("state")
  ) {
    const origin = process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI ?? request.url;
    return NextResponse.redirect(new URL("/admin", origin));
  }
  try {
    const response = await callback(request);
    console.log(
      "[cms-auth] WorkOS callback completed.",
      response.status,
      response.headers.get("location"),
    );
    return response;
  } catch (error) {
    console.error("[cms-auth] WorkOS callback failed.", error);
    throw error;
  }
}
