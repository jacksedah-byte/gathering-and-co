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

export function useCmsPartners(): {
  partners: CmsPartner[];
  settings: CmsPartnerSettings;
  loading: boolean;
} {
  const remotePartners = useQuery(
    api.cms.listPublishedPartners,
    isConvexConfigured ? {} : "skip",
  );
  const remoteSettings = useQuery(
    api.cms.getPartnerSettings,
    isConvexConfigured ? {} : "skip",
  );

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
