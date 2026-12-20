"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";
import { CONSENT_EVENT, readConsent } from "./consent";

/** Analytics and marketing tags chosen in the CMS. They load only after the visitor allows analytics. */
export default function IntegrationsScripts() {
  const config = useQuery(api.site.publicConfig, isConvexConfigured ? {} : "skip");
  const seo = useQuery(api.seo.publicSettings, isConvexConfigured ? {} : "skip");
  const [allowed, setAllowed] = useState(false);
  const noticeOn = config?.cookieNoticeEnabled === true;

  useEffect(() => {
    const update = () => {
      const staffPage = /^\/(admin|preview|sign-in|callback)(\/|$)/.test(window.location.pathname);
      setAllowed(config !== undefined && !staffPage && (!noticeOn || readConsent()?.analytics === true));
    };
    update();
    window.addEventListener(CONSENT_EVENT, update);
    return () => window.removeEventListener(CONSENT_EVENT, update);
  }, [config, noticeOn]);

  if (!allowed || !seo) return null;
  const { ga4Id, gtmId, metaPixelId, linkedinPartnerId, tiktokPixelId, clarityId } = seo;

  return <>
    {gtmId && <Script id="tgc-gtm" strategy="afterInteractive" dangerouslySetInnerHTML={{
      __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
    }} />}
    {ga4Id && <>
      <Script id="tgc-ga4-src" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} />
      <Script id="tgc-ga4" strategy="afterInteractive" dangerouslySetInnerHTML={{
        __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}');`,
      }} />
    </>}
    {metaPixelId && <Script id="tgc-meta-pixel" strategy="afterInteractive" dangerouslySetInnerHTML={{
      __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${metaPixelId}');fbq('track','PageView');`,
    }} />}
    {linkedinPartnerId && <Script id="tgc-linkedin" strategy="afterInteractive" dangerouslySetInnerHTML={{
      __html: `_linkedin_partner_id="${linkedinPartnerId}";window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push(_linkedin_partner_id);(function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var s=document.getElementsByTagName("script")[0];var b=document.createElement("script");b.type="text/javascript";b.async=true;b.src="https://snap.licdn.com/li.lms-analytics/insight.min.js";s.parentNode.insertBefore(b,s)})(window.lintrk);`,
    }} />}
    {tiktokPixelId && <Script id="tgc-tiktok" strategy="afterInteractive" dangerouslySetInnerHTML={{
      __html: `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=d.createElement("script");o.type="text/javascript",o.async=!0,o.src=r+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${tiktokPixelId}');ttq.page();}(window,document,'ttq');`,
    }} />}
    {clarityId && <Script id="tgc-clarity" strategy="afterInteractive" dangerouslySetInnerHTML={{
      __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","${clarityId}");`,
    }} />}
  </>;
}
