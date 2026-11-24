"use client";

import { Md } from "./cms-render";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";

const KEY = "gathering-co-notice-dismissed";

/** A dismissible privacy notice, switched on under CMS → Settings. */
export default function CookieNotice() {
  const config = useQuery(api.site.publicConfig, isConvexConfigured ? {} : "skip");
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    let stored = false;
    try {
      stored = window.localStorage.getItem(KEY) === "1";
    } catch {
      stored = false;
    }
    const frame = requestAnimationFrame(() => setDismissed(stored));
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!config?.cookieNoticeEnabled || dismissed) return null;
  const close = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      // The notice simply shows again next visit.
    }
  };
  return <div className="cms-cookie-notice" role="region" aria-label="Privacy notice">
    <p><Md text={config.cookieNoticeText} /> <Link href="/privacy-policy">Privacy notice</Link></p>
    <button type="button" onClick={close}>OK</button>
  </div>;
}
