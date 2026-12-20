"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { CmsDesignSettings, CmsPageContent, CmsPartner, CmsPartnerSettings, CmsSiteSettings } from "./cms-content";

/**
 * What the server already read from the CMS for this page: published pages, design, site
 * settings and the web addresses of uploaded images. The browser shows these straight away,
 * so a reload never flashes the old built-in wording or photos before the CMS version loads.
 */
export type CmsSeed = {
  pages: Record<string, CmsPageContent | null>;
  media: Record<string, string>;
  design?: Partial<CmsDesignSettings> | null;
  settings?: Partial<CmsSiteSettings> | null;
  /** Published partners and their carousel settings, read on the server so the section shows in the first paint. */
  partners?: CmsPartner[] | null;
  partnerSettings?: Partial<CmsPartnerSettings> | null;
};

const SeedContext = createContext<CmsSeed>({ pages: {}, media: {} });

export function CmsSeedProvider({ seed, children }: { seed: Partial<CmsSeed>; children: ReactNode }) {
  const parent = useContext(SeedContext);
  const value = useMemo<CmsSeed>(() => ({
    pages: { ...parent.pages, ...(seed.pages ?? {}) },
    media: { ...parent.media, ...(seed.media ?? {}) },
    design: seed.design === undefined ? parent.design : seed.design,
    settings: seed.settings === undefined ? parent.settings : seed.settings,
    partners: seed.partners === undefined ? parent.partners : seed.partners,
    partnerSettings: seed.partnerSettings === undefined ? parent.partnerSettings : seed.partnerSettings,
  }), [parent, seed]);
  return <SeedContext.Provider value={value}>{children}</SeedContext.Provider>;
}

export function useCmsSeed() {
  return useContext(SeedContext);
}
