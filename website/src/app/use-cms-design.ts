"use client";

import { useSyncExternalStore } from "react";
import { CMS_DESIGN_EVENT, DEFAULT_CMS_DESIGN, readCmsDesign, type CmsDesignSettings } from "./cms-content";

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
  return JSON.parse(serialized) as CmsDesignSettings;
}