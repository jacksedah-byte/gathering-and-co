"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CMS_PAGE_EVENT, readCmsPages, readCmsPreviewPages, type CmsPageContent } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";
import { useCmsSeed } from "./cms-seed";

function readPage(slug: string): CmsPageContent | undefined {
  const preview = new URLSearchParams(window.location.search).get("cmsPreview") === "1"
    ? readCmsPreviewPages()[slug]
    : undefined;
  const page = preview ?? readCmsPages()[slug];
  return preview ? { ...page, status: "Published" } : page;
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CMS_PAGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CMS_PAGE_EVENT, onStoreChange);
  };
}

export function useCmsPage(slug: string): CmsPageContent | undefined {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const serialized = useSyncExternalStore(
    subscribe,
    () => (isMounted ? JSON.stringify(readPage(slug) ?? null) : "null"),
    () => "null",
  );
  const isEditorPreview = isMounted && new URLSearchParams(window.location.search).get("cmsPreview") === "1";
  const remotePage = useQuery(api.cms.getPublishedPage, isConvexConfigured && !isEditorPreview ? { slug } : "skip");
  const localPage = isMounted ? JSON.parse(serialized) as CmsPageContent | null : null;
  // Until the live query answers, use what the server already read, so nothing flashes.
  const seeded = useCmsSeed().pages[slug];
  const page = isConvexConfigured && !isEditorPreview
    ? (remotePage === undefined ? seeded ?? undefined : remotePage ?? undefined)
    : localPage ?? undefined;
  const socialImageUrl = useCmsMediaUrl(page?.status === "Published" ? page.socialImage : undefined);

  useEffect(() => {
    if (!isMounted) return;
    if (page?.status !== "Published") return;

    const previousTitle = document.title;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previousDescription = description?.content;
    const socialImage = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
    const previousSocialImage = socialImage?.content;
    let createdSocialImage: HTMLMetaElement | undefined;

    if (page.seoTitle) document.title = page.seoTitle;
    if (page.seoDescription && description) description.content = page.seoDescription;
    if (socialImageUrl) {
      const meta = socialImage ?? document.createElement("meta");
      if (!socialImage) {
        meta.setAttribute("property", "og:image");
        document.head.append(meta);
        createdSocialImage = meta;
      }
      meta.content = socialImageUrl;
    }

    return () => {
      document.title = previousTitle;
      if (description && previousDescription !== undefined) description.content = previousDescription;
      if (socialImage && previousSocialImage !== undefined) socialImage.content = previousSocialImage;
      createdSocialImage?.remove();
    };
  }, [isMounted, page?.status, page?.seoTitle, page?.seoDescription, page?.socialImage, slug, socialImageUrl]);

  if (!isMounted) return seeded ?? undefined;
  return page;
}
