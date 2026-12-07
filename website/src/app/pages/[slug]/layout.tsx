import type { ReactNode } from "react";
import { pageMetadata } from "../../cms-data";

/** Search title, description, share image and hide-from-search for pages made in the CMS. */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return pageMetadata(`pages/${slug}`, { title: "The Gathering & Co.", description: "Good things happen when people come together." });
}

export default function CmsCreatedPageLayout({ children }: { children: ReactNode }) {
  return children;
}
