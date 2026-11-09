import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { getSignInUrl } from "@workos-inc/authkit-nextjs";

export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("returnTo") ?? "/admin";
  const returnTo = requested.startsWith("/") && !requested.startsWith("//") ? requested : "/admin";
  if (!process.env.WORKOS_CLIENT_ID) redirect("/admin");
  console.log("[cms-auth] Sign-in started.", returnTo);
  const url = await getSignInUrl({ returnTo });
  redirect(url);
}
