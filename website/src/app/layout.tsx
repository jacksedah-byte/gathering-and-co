import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import CmsDesignProvider from "./cms-design-provider";
import CmsRuntimeProvider from "./cms-runtime-provider";
import { siteUrl } from "./site-url";
import "./globals.css";
import "./reference.css";

const description =
  "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "The Gathering & Co. | Good things happen when people come together",
    template: "%s",
  },
  description,
  applicationName: "The Gathering & Co.",
  openGraph: {
    title: "The Gathering & Co.",
    description: "Every gathering begins with a reason.",
    siteName: "The Gathering & Co.",
    type: "website",
    locale: "en_KE",
    images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: "The Gathering & Co." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Gathering & Co.",
    description: "Every gathering begins with a reason.",
    images: ["/brand/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#111111",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CmsRuntimeProvider>
          <CmsDesignProvider>{children}</CmsDesignProvider>
        </CmsRuntimeProvider>
      </body>
    </html>
  );
}
