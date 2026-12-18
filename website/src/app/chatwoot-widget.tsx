"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";
import { CONSENT_EVENT, readConsent } from "./consent";

const CHATWOOT_BASE_URL = "https://app.chatwoot.com";
const CHATWOOT_WEBSITE_TOKEN = "xQeiY2MYVpHjYtdWda1Kk6b1";

/** The chat box loads only after the visitor allows chat (when cookie choices are switched on). */
export default function ChatwootWidget() {
  const config = useQuery(api.site.publicConfig, isConvexConfigured ? {} : "skip");
  const [allowed, setAllowed] = useState(false);
  const noticeOn = config?.cookieNoticeEnabled === true;

  useEffect(() => {
    const update = () => {
      if (config === undefined) return setAllowed(false);
      setAllowed(!noticeOn || readConsent()?.chat === true);
    };
    update();
    window.addEventListener(CONSENT_EVENT, update);
    return () => window.removeEventListener(CONSENT_EVENT, update);
  }, [config, noticeOn]);

  if (!allowed) return null;
  return (
    <Script
      id="chatwoot-widget"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `(function(d,t){if(/^\\/(admin|sign-in|callback)(\\/|$)/.test(location.pathname))return;var BASE_URL="${CHATWOOT_BASE_URL}";var g=d.createElement(t),s=d.getElementsByTagName(t)[0];g.src=BASE_URL+"/packs/js/sdk.js";g.async=true;s.parentNode.insertBefore(g,s);g.onload=function(){window.chatwootSDK.run({websiteToken:"${CHATWOOT_WEBSITE_TOKEN}",baseUrl:BASE_URL});};})(document,"script");`,
      }}
    />
  );
}
