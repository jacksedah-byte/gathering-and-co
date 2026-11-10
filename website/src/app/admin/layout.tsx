import type { Metadata } from "next";
import type { ReactNode } from "react";
import { connection } from "next/server";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { CmsAuthProvider } from "../cms-runtime-provider";
import { isWorkOSConfigured } from "../workos-config";
import "./admin.css";

export const metadata: Metadata = {
  title: "CMS | The Gathering & Co.",
  robots: { index: false, follow: false },
};

// The CMS reads the WorkOS session on every request, so it is never prerendered.
export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (!isWorkOSConfigured()) {
    return (
      <CmsAuthProvider workosEnabled={false}>
        {children}
      </CmsAuthProvider>
    );
  }

  await connection();
  const auth = await withAuth().catch((error: unknown) => {
    console.error("[cms-auth] Could not read the WorkOS session.", error);
    return { user: null as null };
  });

  return (
    <CmsAuthProvider workosEnabled initialAuth={{ user: auth.user }}>
      {children}
    </CmsAuthProvider>
  );
}
