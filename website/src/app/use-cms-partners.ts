"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import {
  DEFAULT_PARTNERS,
  DEFAULT_PARTNER_SETTINGS,
  type CmsPartner,
  type CmsPartnerSettings,
} from "./cms-content";
import { isConvexConfigured } from "./cms-runtime-provider";
import { useCmsSeed } from "./cms-seed";

export function useCmsPartners(): {
  partners: CmsPartner[];
  settings: CmsPartnerSettings;
  loading: boolean;
} {
  const seed = useCmsSeed();
  // Partners are read on the server and handed over with the page, so the section is in the first paint.
  const seeded = seed.partners != null;
  const remotePartners = useQuery(
    api.cms.listPublishedPartners,
    isConvexConfigured && !seeded ? {} : "skip",
  );
  const remoteSettings = useQuery(
    api.cms.getPartnerSettings,
    isConvexConfigured && !seeded ? {} : "skip",
  );

  if (seeded) {
    return {
      partners: seed.partners ?? [],
      settings: { ...DEFAULT_PARTNER_SETTINGS, ...(seed.partnerSettings ?? {}) },
      loading: false,
    };
  }

  const partners = isConvexConfigured
    ? ((remotePartners ?? []) as CmsPartner[])
    : DEFAULT_PARTNERS;
  const settings = isConvexConfigured
    ? { ...DEFAULT_PARTNER_SETTINGS, ...(remoteSettings ?? {}) }
    : DEFAULT_PARTNER_SETTINGS;

  return {
    partners,
    settings,
    loading: isConvexConfigured && (remotePartners === undefined || remoteSettings === undefined),
  };
}
