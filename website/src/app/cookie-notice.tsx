"use client";

import { Md } from "./cms-render";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";
import { readConsent, saveConsent } from "./consent";

/** Cookie choices for visitors: accept all, only what is needed, or pick each kind. Switched on under CMS → Settings. */
export default function CookieNotice() {
  const config = useQuery(api.site.publicConfig, isConvexConfigured ? {} : "skip");
  const record = useMutation(api.site.recordCookieConsent);
  const [chosen, setChosen] = useState(true);
  const [choosing, setChoosing] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [chat, setChat] = useState(false);

  useEffect(() => {
    const stored = readConsent();
    const frame = requestAnimationFrame(() => {
      setChosen(Boolean(stored));
      if (stored) {
        setAnalytics(stored.analytics);
        setChat(stored.chat);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!config?.cookieNoticeEnabled || chosen) return null;

  const save = (choice: { analytics: boolean; chat: boolean }) => {
    setChosen(true);
    saveConsent(choice);
    if (isConvexConfigured) {
      void record({ analytics: choice.analytics, chat: choice.chat, sourcePath: window.location.pathname }).catch(() => undefined);
    }
  };

  return <div className="cms-cookie-notice" role="region" aria-label="Cookie choices">
    <p><Md text={config.cookieNoticeText} /> <Link href="/privacy-policy">Privacy notice</Link></p>
    {choosing && <div className="cms-cookie-options">
      <label><input type="checkbox" checked disabled /> <span><b>Needed</b> — keeps the site working. Always on.</span></label>
      <label><input type="checkbox" checked={analytics} onChange={(event) => setAnalytics(event.target.checked)} /> <span><b>Analytics</b> — anonymous counts of pages and clicks. No profile is built.</span></label>
      <label><input type="checkbox" checked={chat} onChange={(event) => setChat(event.target.checked)} /> <span><b>Chat</b> — loads the message box straight away. It also loads whenever you press Chat.</span></label>
    </div>}
    <div className="cms-cookie-actions">
      {choosing
        ? <button type="button" onClick={() => save({ analytics, chat })}>Save choices</button>
        : <>
            <button type="button" className="cms-cookie-secondary" onClick={() => setChoosing(true)}>Choose</button>
            <button type="button" className="cms-cookie-secondary" onClick={() => save({ analytics: false, chat: false })}>Only what&apos;s needed</button>
            <button type="button" onClick={() => save({ analytics: true, chat: true })}>Accept all</button>
          </>}
    </div>
  </div>;
}
