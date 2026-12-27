import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import CmsDesignProvider from "./cms-design-provider";
import CmsRuntimeProvider from "./cms-runtime-provider";
import AnalyticsTracker from "./analytics-tracker";
import ErrorWatch from "./error-watch";
import CookieNotice from "./cookie-notice";
import ChatwootWidget from "./chatwoot-widget";
import { JsonLd } from "./cms-render";
import IntegrationsScripts from "./integrations-scripts";
import { contactEmails, getDesignBundle, getPartners, getSeoConfig, getSiteConfig } from "./cms-data";
import { CmsSeedProvider } from "./cms-seed";
import { DEFAULT_CMS_DESIGN } from "./cms-content";
import { siteUrl } from "./site-url";
import "./globals.css";
import "./reference.css";
import "./collections.css";
import "./buttons.css";
import "./text-size.css";
import "./dark-theme.css";
import "./dark-fixes.css";
import "./seasons.css";
import "./closing-cta.css";
import "./partners-room.css";
import "./site-polish.css";
import "./cms-blocks-extra.css";

const fallbackDescription =
  "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room.";

export async function generateMetadata(): Promise<Metadata> {
  const [config, seo] = await Promise.all([getSiteConfig(), getSeoConfig()]);
  const description = seo.defaultDescription || config?.seoDefaultDescription || fallbackDescription;
  const title = seo.defaultTitle || "The Gathering & Co. | Good things happen when people come together";
  const imageUrl = seo.shareImageUrl || config?.seoDefaultImageUrl || null;
  const image = imageUrl
    ? { url: imageUrl, alt: "The Gathering & Co." }
    : { url: "/brand/og-image.png", width: 1200, height: 630, alt: "The Gathering & Co." };
  const other: Record<string, string> = {};
  if (seo.bingVerification) other["msvalidate.01"] = seo.bingVerification;
  if (seo.pinterestVerification) other["p:domain_verify"] = seo.pinterestVerification;
  if (seo.facebookVerification) other["facebook-domain-verification"] = seo.facebookVerification;
  const google = seo.googleVerification || config?.searchConsoleCode || "";
  const verification: { google?: string; yandex?: string; other?: Record<string, string> } = {};
  if (google) verification.google = google;
  if (seo.yandexVerification) verification.yandex = seo.yandexVerification;
  if (Object.keys(other).length) verification.other = other;
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: title,
      template: "%s",
    },
    description,
    applicationName: "The Gathering & Co.",
    keywords: ["event strategy", "event management", "conferences", "Nairobi", "Kenya", "partnerships", "brand experiences"],
    openGraph: {
      title,
      description,
      siteName: "The Gathering & Co.",
      type: "website",
      locale: seo.locale || "en_KE",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url],
      ...(seo.twitterHandle ? { site: `@${seo.twitterHandle}`, creator: `@${seo.twitterHandle}` } : {}),
    },
    ...(Object.keys(verification).length ? { verification } : {}),
  };
}

export const viewport: Viewport = {
  themeColor: "#1f3954",
};

async function OrganizationData() {
  const [config, seo] = await Promise.all([getSiteConfig(), getSeoConfig()]);
  const url = siteUrl();
  const location = config?.location || "Nairobi, Kenya";
  const [locality] = location.split(",").map((part) => part.trim());
  if (seo.structuredData === false || config?.structuredData === false) return null;
  const sameAs = [...new Set([
    ...(config?.socials ?? []).map((social) => social.href),
    ...(seo.platforms ?? []).map((platform) => platform.url),
  ].filter((href) => href.startsWith("https://")))];
  return <JsonLd data={{
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": `${url}/#organization`,
        name: config?.companyName || "The Gathering & Co.",
        legalName: config?.organizationLegalName || "The Gathering & Co.",
        description: seo.defaultDescription || "Event strategy, conferences and convenings, event management and production, brand experiences, partnerships and event communications, based in Nairobi, Kenya.",
        url,
        logo: config?.logoUrl || `${url}/icon.png`,
        image: seo.shareImageUrl || `${url}/brand/og-image.png`,
        email: contactEmails(config).general,
        contactPoint: [
          { "@type": "ContactPoint", contactType: "customer service", email: contactEmails(config).general, telephone: config?.phone || undefined, areaServed: "KE", availableLanguage: ["English"] },
          { "@type": "ContactPoint", contactType: "partnerships", email: contactEmails(config).partnerships, areaServed: "KE", availableLanguage: ["English"] },
        ],
        telephone: config?.phone || undefined,
        address: {
          "@type": "PostalAddress",
          streetAddress: config?.streetAddress || undefined,
          addressLocality: locality || "Nairobi",
          addressCountry: "KE",
        },
        areaServed: [{ "@type": "Country", name: "Kenya" }, { "@type": "Place", name: "East Africa" }],
        knowsAbout: ["Event strategy", "Conferences", "Convenings", "Event management", "Event production", "Brand experiences", "Sponsorship", "Event communications"],
        sameAs,
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        url: `${url}/`,
        name: config?.companyName || "The Gathering & Co.",
        publisher: { "@id": `${url}/#organization` },
        inLanguage: "en",
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${url}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  }} />;
}

/** CSS values for the published design, written into the page so colours, fonts and sizes are right before any script runs. */
function designCss(design: Partial<typeof DEFAULT_CMS_DESIGN> | null) {
  if (!design) return "";
  const d = { ...DEFAULT_CMS_DESIGN, ...design };
  const safe = (value: unknown) => String(value ?? "").replace(/[;{}<>"\\]/g, "");
  const scale = (value: number | undefined) => String(Math.min(2, Math.max(0.7, (value ?? 100) / 100)));
  const vars: [string, string][] = [
    ["--ref-paper", safe(d.paper)], ["--ref-paper-deep", safe(d.paperDeep)], ["--ref-ink", safe(d.ink)], ["--ref-muted", safe(d.muted)],
    ["--ref-green", safe(d.accent)], ["--ref-accent", safe(d.accent)], ["--ref-blue", safe(d.accentSoft)], ["--ref-navy", safe(d.dark)], ["--ref-dark", safe(d.darkAlt)],
    ["--ref-font", `'${safe(d.font)}', sans-serif`], ["--ref-display-font", `'${safe(d.displayFont)}', sans-serif`],
    ["--ref-content-width", `${Number(d.contentWidth) || 1200}px`], ["--ref-radius", `${Number(d.cornerRadius) || 0}px`],
    ["--ts-heading", scale(d.headingSize)], ["--ts-sub", scale(d.subheadingSize)], ["--ts-body", scale(d.bodySize)],
  ];
  return `:root{${vars.filter(([, value]) => value).map(([key, value]) => `${key}:${value}`).join(";")}}`;
}

/** Reads the published design and site settings on the server and hands them to the page. */
async function DesignSeed({ children }: { children: ReactNode }) {
  const [{ design, settings, media }, partnerData] = await Promise.all([getDesignBundle(), getPartners()]);
  const css = designCss(design as Partial<typeof DEFAULT_CMS_DESIGN> | null);
  return <CmsSeedProvider seed={{ design, settings, media: { ...partnerData.media, ...media }, partners: partnerData.partners, partnerSettings: partnerData.settings }}>
    {css && <style id="cms-design-seed" dangerouslySetInnerHTML={{ __html: css }} />}
    {children}
  </CmsSeedProvider>;
}

const THEME_SCRIPT = `try{var d=document.documentElement;if(/^\\/(admin|sign-in|callback)(\\/|$)/.test(location.pathname)){d.dataset.theme="light"}else{var t=localStorage.getItem("tgc-theme");if(t==="light"||t==="dark")d.dataset.theme=t}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="dark light" />
        {/* Apply the visitor's saved choice before the page paints, so light mode doesn't flash dark. Dark is the default. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <OrganizationData />
        <CmsRuntimeProvider>
          <DesignSeed><CmsDesignProvider>{children}</CmsDesignProvider></DesignSeed>
          <Suspense fallback={null}>
            <AnalyticsTracker />
          </Suspense>
          <ErrorWatch />
          <IntegrationsScripts />
          <CookieNotice />
          <ChatwootWidget />
        </CmsRuntimeProvider>
      </body>
    </html>
  );
}
