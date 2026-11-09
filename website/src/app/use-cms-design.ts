"use client";

import { useSyncExternalStore } from "react";
import { CMS_DESIGN_EVENT, DEFAULT_CMS_DESIGN, readCmsDesign, type CmsDesignSettings } from "./cms-content";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CMS_DESIGN_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CMS_DESIGN_EVENT, onStoreChange);
  };
}

export function useCmsDesign(): CmsDesignSettings {
  const serialized = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(readCmsDesign()),
    () => JSON.stringify(DEFAULT_CMS_DESIGN),
  );
  const remoteDesign = useQuery(api.cms.getPublishedDesign, isConvexConfigured ? {} : "skip");
  if (isConvexConfigured && remoteDesign !== undefined) {
    return {
      ...DEFAULT_CMS_DESIGN,
      ...(remoteDesign ?? {}),
      logoText: remoteDesign?.logoText?.trim() || DEFAULT_CMS_DESIGN.logoText,
    };
  }
  return JSON.parse(serialized) as CmsDesignSettings;
}