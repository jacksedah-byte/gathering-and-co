"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { DEFAULT_SITE_SETTINGS, type CmsSiteSettings } from "./cms-content";
import { isConvexConfigured } from "./cms-runtime-provider";
import { useCmsSeed } from "./cms-seed";

export function useCmsSiteSettings(): CmsSiteSettings {
  const queried = useQuery(api.cms.getSiteSettings, isConvexConfigured ? {} : "skip");
  const seed = useCmsSeed().settings;
  const remote = queried === undefined ? (seed as unknown as typeof queried) ?? undefined : queried;
  if (!isConvexConfigured) return DEFAULT_SITE_SETTINGS;
  return { ...DEFAULT_SITE_SETTINGS, ...(remote ?? {}) };
}
