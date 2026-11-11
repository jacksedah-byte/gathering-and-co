import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import CmsDesignProvider from "./cms-design-provider";
import CmsRuntimeProvider from "./cms-runtime-provider";
import AnalyticsTracker from "./analytics-tracker";
import CookieNotice from "./cookie-notice";
import { JsonLd } from "./cms-render";
import { contactEmails, getSiteConfig } from "./cms-data";
import { siteUrl } from "./site-url";
import "./globals.css";
import "./reference.css";
import "./collections.css";

const fallbackDescription =
  "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room.";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig();
  const description = config?.seoDefaultDescription || fallbackDescription;
  const image = config?.seoDefaultImageUrl
    ? { url: config.seoDefaultImageUrl, alt: "The Gathering & Co." }
    : { url: "/brand/og-image.png", width: 1200, height: 630, alt: "The Gathering & Co." };
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: "The Gathering & Co. | Good things happen when people come together",
      template: "%s",
    },
    description,
    applicationName: "The Gathering & Co.",
    openGraph: {
      title: "The Gathering & Co.",
      description,
      siteName: "The Gathering & Co.",
      type: "website",
      locale: "en_KE",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: "The Gathering & Co.",
      description,
      images: [image.url],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#1f3954",
};

async function OrganizationData() {
  const config = await getSiteConfig();
  const url = siteUrl();
  return <JsonLd data={{
    "@context": "https://schema.org",
    "@type": "Organization",
    name: config?.companyName || "The Gathering & Co.",
    legalName: config?.organizationLegalName || "The Gathering & Co.",
    url,
    logo: config?.logoUrl || `${url}/icon.png`,
    email: contactEmails(config).general,
    contactPoint: [
      { "@type": "ContactPoint", contactType: "customer service", email: contactEmails(config).general, areaServed: "KE", availableLanguage: ["English"] },
      { "@type": "ContactPoint", contactType: "partnerships", email: contactEmails(config).partnerships, areaServed: "KE", availableLanguage: ["English"] },
    ],
    telephone: config?.phone || undefined,
    address: config?.location ? { "@type": "PostalAddress", addressLocality: config.location } : undefined,
    sameAs: (config?.socials ?? []).map((social) => social.href).filter((href) => href.startsWith("https://")),
  }} />;
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <OrganizationData />
        <CmsRuntimeProvider>
          <CmsDesignProvider>{children}</CmsDesignProvider>
          <Suspense fallback={null}>
            <AnalyticsTracker />
          </Suspense>
          <CookieNotice />
        </CmsRuntimeProvider>
      </body>
    </html>
  );
}
