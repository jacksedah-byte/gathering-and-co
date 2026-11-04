"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CMS_PAGE_EVENT, readCmsPages, type CmsPageContent } from "./cms-content";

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
    () => (isMounted ? JSON.stringify(readCmsPages()[slug] ?? null) : "null"),
    () => "null",
  );

  if (!isMounted) return undefined;
  const value = JSON.parse(serialized) as CmsPageContent | null;
  return value ?? undefined;
}
