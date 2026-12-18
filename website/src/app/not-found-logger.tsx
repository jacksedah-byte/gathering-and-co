"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";

/** Tells the CMS which missing address a visitor asked for, so a redirect can be suggested. */
export default function NotFoundLogger() {
  const pathname = usePathname();
  const record = useMutation(api.site.recordNotFound);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!isConvexConfigured || !pathname || last.current === pathname) return;
    last.current = pathname;
    void record({ path: pathname, agent: navigator.userAgent.slice(0, 200) }).catch(() => undefined);
  }, [pathname, record]);
  return null;
}
