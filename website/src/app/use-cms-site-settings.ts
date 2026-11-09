"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { DEFAULT_SITE_SETTINGS, type CmsSiteSettings } from "./cms-content";
import { isConvexConfigured } from "./cms-runtime-provider";

export function useCmsSiteSettings(): CmsSiteSettings {
  const remote = useQuery(api.cms.getSiteSettings, isConvexConfigured ? {} : "skip");
  if (!isConvexConfigured) return DEFAULT_SITE_SETTINGS;
  return { ...DEFAULT_SITE_SETTINGS, ...(remote ?? {}) };
}
