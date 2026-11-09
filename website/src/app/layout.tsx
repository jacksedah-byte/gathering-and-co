import type { Metadata } from "next";
import type { ReactNode } from "react";
import { connection } from "next/server";
import { withAuth } from "@workos-inc/authkit-nextjs";
import CmsDesignProvider from "./cms-design-provider";
import CmsRuntimeProvider from "./cms-runtime-provider";
import "./globals.css";
import "./reference.css";

export const metadata: Metadata = {
  title: "The Gathering & Co. | Good things happen when people come together",
  description: "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room.",
  openGraph: {
    title: "The Gathering & Co.",
    description: "Every gathering begins with a reason.",
    type: "website",
  },
};

export const instant = false;

const workosEnabled = Boolean(
  process.env.WORKOS_CLIENT_ID &&
    process.env.WORKOS_API_KEY &&
    process.env.WORKOS_COOKIE_PASSWORD &&
    process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI,
);

export default async function RootLayout({ children }: { children: ReactNode }) {
  if (workosEnabled) await connection();
  const auth = workosEnabled
    ? await withAuth().catch((error: unknown) => {
        console.error("[cms-auth] Could not read the WorkOS session.", error);
        return { user: null as null };
      })
    : null;

  return (
    <html lang="en">
      <body>
        <CmsRuntimeProvider
          workosEnabled={workosEnabled}
          initialAuth={auth ? { user: auth.user } : undefined}
        >
          <CmsDesignProvider>{children}</CmsDesignProvider>
        </CmsRuntimeProvider>
      </body>
    </html>
  );
}
