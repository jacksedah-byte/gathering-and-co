/** Search, sharing, verification, analytics and platform settings, shared by the CMS and the website. */

export const SEO_PLATFORM_KINDS = [
  "Owned website",
  "Social profile",
  "Booking & scheduling",
  "Messaging",
  "Newsletter & email",
  "Payments & commerce",
  "Publishing & content",
  "Other system",
] as const;

export type SeoPlatform = { name: string; url: string; kind: string; note?: string };

export type SeoSettings = {
  indexable: boolean;
  defaultTitle: string;
  defaultDescription: string;
  shareImage?: string;
  twitterHandle: string;
  locale: string;
  structuredData: boolean;
  sitemapEnabled: boolean;
  robotsExtra: string;
  googleVerification: string;
  bingVerification: string;
  yandexVerification: string;
  pinterestVerification: string;
  facebookVerification: string;
  ga4Id: string;
  gtmId: string;
  metaPixelId: string;
  linkedinPartnerId: string;
  tiktokPixelId: string;
  clarityId: string;
  platforms: SeoPlatform[];
};

export type SeoPublicSettings = SeoSettings & { shareImageUrl: string | null };

export const DEFAULT_SEO_SETTINGS: SeoSettings = {
  indexable: true,
  defaultTitle: "The Gathering & Co. | Good things happen when people come together",
  defaultDescription:
    "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room.",
  shareImage: "",
  twitterHandle: "",
  locale: "en_KE",
  structuredData: true,
  sitemapEnabled: true,
  robotsExtra: "",
  googleVerification: "",
  bingVerification: "",
  yandexVerification: "",
  pinterestVerification: "",
  facebookVerification: "",
  ga4Id: "",
  gtmId: "",
  metaPixelId: "",
  linkedinPartnerId: "",
  tiktokPixelId: "",
  clarityId: "",
  platforms: [],
};
