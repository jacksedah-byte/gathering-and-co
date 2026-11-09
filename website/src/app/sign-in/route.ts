import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { getSignInUrl } from "@workos-inc/authkit-nextjs";
import { callbackUrlFor, isWorkOSConfigured } from "../workos-config";

export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("returnTo") ?? "/admin";
  const returnTo = requested.startsWith("/") && !requested.startsWith("//") ? requested : "/admin";
  if (!isWorkOSConfigured()) redirect("/admin");

  let url: string;
  try {
    url = await getSignInUrl({
      returnTo,
      redirectUri: callbackUrlFor(request.headers, request.url),
    });
  } catch (error) {
    console.error("[cms-auth] Could not create the WorkOS sign-in URL.", error);
    redirect("/admin?auth_error=sign_in");
  }
  redirect(url);
}
