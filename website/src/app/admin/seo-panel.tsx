"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import CmsMediaField from "../cms-media-field";
import {
  DEFAULT_SEO_SETTINGS,
  SEO_PLATFORM_KINDS,
  type SeoPlatform,
  type SeoSettings,
} from "../seo-settings";
import { useCms } from "./cms-context";
import { Button, Card, Notice, PageHeader, SelectField, Skeleton, Tabs, TextArea, TextField, Toggle, errorMessage, useUi } from "./cms-ui";

type TabId = "search" | "sharing" | "verify" | "tags" | "platforms";

type RemoteSettings = SeoSettings & { shareImageUrl?: string | null };

function pick(remote: RemoteSettings): SeoSettings {
  return {
    indexable: remote.indexable,
    defaultTitle: remote.defaultTitle,
    defaultDescription: remote.defaultDescription,
    shareImage: remote.shareImage ?? "",
    twitterHandle: remote.twitterHandle ?? "",
    locale: remote.locale ?? "en_KE",
    structuredData: remote.structuredData !== false,
    sitemapEnabled: remote.sitemapEnabled !== false,
    robotsExtra: remote.robotsExtra ?? "",
    googleVerification: remote.googleVerification ?? "",
    bingVerification: remote.bingVerification ?? "",
    yandexVerification: remote.yandexVerification ?? "",
    pinterestVerification: remote.pinterestVerification ?? "",
    facebookVerification: remote.facebookVerification ?? "",
    ga4Id: remote.ga4Id ?? "",
    gtmId: remote.gtmId ?? "",
    metaPixelId: remote.metaPixelId ?? "",
    linkedinPartnerId: remote.linkedinPartnerId ?? "",
    tiktokPixelId: remote.tiktokPixelId ?? "",
    clarityId: remote.clarityId ?? "",
    platforms: (remote.platforms ?? []).map((platform) => ({ ...platform })),
  };
}

export default function SeoPanel() {
  const { canEdit, setDirty } = useCms();
  const { toast } = useUi();
  const remote = useQuery(api.seo.getAdminSettings, {}) as RemoteSettings | undefined;
  const save = useMutation(api.seo.saveSettings);
  const [draft, setDraft] = useState<SeoSettings | null>(null);
  const [tab, setTab] = useState<TabId>("search");
  const [busy, setBusy] = useState(false);
  const editable = canEdit("settings");

  useEffect(() => {
    if (remote && !draft) requestAnimationFrame(() => setDraft(pick(remote)));
  }, [remote, draft]);

  const dirty = remote && draft ? JSON.stringify(pick(remote)) !== JSON.stringify(draft) : false;
  useEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);

  if (!draft || !remote) return <div className="cms-page"><PageHeader kicker="Admin" title="SEO & integrations" description="Search, sharing, verification, tracking tags and the platforms the company owns." /><Card><Skeleton rows={6} /></Card></div>;

  const set = (patch: Partial<SeoSettings>) => setDraft({ ...draft, ...patch });
  const setPlatform = (index: number, patch: Partial<SeoPlatform>) =>
    set({ platforms: draft.platforms.map((platform, i) => (i === index ? { ...platform, ...patch } : platform)) });

  const submit = async () => {
    setBusy(true);
    try {
      await save({ settings: draft });
      setDirty(false);
      toast("SEO and integration settings saved.");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  };

  const saveBar = editable && <div className="cms-save-bar">
    <span>{dirty ? "● Unsaved changes" : "All changes saved"}</span>
    {dirty && <Button variant="ghost" onClick={() => setDraft(pick(remote))}>Discard</Button>}
    <Button variant="primary" busy={busy} disabled={!dirty} onClick={() => void submit()}>Save changes</Button>
  </div>;

  return <div className="cms-page">
    <PageHeader kicker="Admin" title="SEO & integrations" description="Control how the site appears on Google, Bing and social platforms, which tracking tags load, and which platforms and systems belong to the company. Per-page titles, descriptions and hiding are in each page's SEO tab."
      actions={editable ? <Button variant="primary" busy={busy} disabled={!dirty} onClick={() => void submit()}>Save changes</Button> : undefined} />

    <Tabs label="SEO sections" value={tab} onChange={setTab} tabs={[
      { value: "search", label: "Search engines" },
      { value: "sharing", label: "Titles & sharing" },
      { value: "verify", label: "Site verification" },
      { value: "tags", label: "Analytics tags" },
      { value: "platforms", label: "Platforms & systems" },
    ]} />

    <div className="cms-tab-body">
      {tab === "search" && <>
        {!editable && <Notice tone="info">You can read these settings but not change them.</Notice>}
        <Card title="Search engine indexing" description="These switches change robots.txt and sitemap.xml for the whole website.">
          <div className="cms-stack">
            <Toggle label="Let search engines list the website" help="When off, robots.txt asks every search engine not to list any page. Use it only while the site is being prepared." checked={draft.indexable} disabled={!editable} onChange={(value) => set({ indexable: value })} />
            <Toggle label="Publish the sitemap" help="Lists every published page at /sitemap.xml and points robots.txt to it." checked={draft.sitemapEnabled} disabled={!editable} onChange={(value) => set({ sitemapEnabled: value })} />
            <TextArea label="Extra robots.txt rules" rows={4} value={draft.robotsExtra} disabled={!editable} onChange={(event) => set({ robotsExtra: event.target.value })} help="One rule per line, for example: Disallow: /private-folder. Allowed lines start with Disallow:, Allow: or Crawl-delay:." />
          </div>
        </Card>
        <Card title="Structured data" description="Tells Google and others who the company is: name, logo, contacts, address, social profiles and the site search box.">
          <Toggle label="Add company and website details to every page" help="Adds hidden data for search engines (schema.org ProfessionalService and WebSite)." checked={draft.structuredData} disabled={!editable} onChange={(value) => set({ structuredData: value })} />
        </Card>
        <Notice tone="info" title="Where to submit the sitemap">After the site is verified, add <code>/sitemap.xml</code> in Google Search Console and in Bing Webmaster Tools. The Sitemap screen checks that the live file loads and counts its links.</Notice>
        {saveBar}
      </>}

      {tab === "sharing" && <>
        {!editable && <Notice tone="info">You can read these settings but not change them.</Notice>}
        <Card title="Default title and description" description="Used when a page does not set its own.">
          <div className="cms-form-grid">
            <TextField label="Default site title" value={draft.defaultTitle} disabled={!editable} maxLength={120} showCount onChange={(event) => set({ defaultTitle: event.target.value })} help="Shown in the browser tab and in search results." />
            <TextArea label="Default search description" rows={3} value={draft.defaultDescription} disabled={!editable} maxLength={320} showCount onChange={(event) => set({ defaultDescription: event.target.value })} help="About 155 characters shows in full on Google." />
          </div>
        </Card>
        <Card title="Link previews" description="How links look when shared on WhatsApp, LinkedIn, X, Facebook and Slack.">
          <div className="cms-form-grid">
            <CmsMediaField label="Default link preview image" kind="image" value={draft.shareImage ?? ""} disabled={!editable} onChange={(value) => set({ shareImage: value })} helpText="1200 × 630 pixels works best." />
            <TextField label="X (Twitter) handle" value={draft.twitterHandle} disabled={!editable} onChange={(event) => set({ twitterHandle: event.target.value })} placeholder="@thegatheringco" help="Shown on X link cards. Leave empty if the company has no X account." />
            <SelectField label="Language and region" value={draft.locale} disabled={!editable} onChange={(event) => set({ locale: event.target.value })} options={[
              { value: "en_KE", label: "English (Kenya)" },
              { value: "en_GB", label: "English (United Kingdom)" },
              { value: "en_US", label: "English (United States)" },
              { value: "en", label: "English" },
            ]} />
          </div>
        </Card>
        {saveBar}
      </>}

      {tab === "verify" && <>
        {!editable && <Notice tone="info">You can read these settings but not change them.</Notice>}
        <Notice tone="info" title="How verification works">Copy the meta tag value (or the whole tag) from each platform and paste it here, save, then press Verify on that platform. Each code appears in the page head as a meta tag.</Notice>
        <Card title="Search engines and social platforms">
          <div className="cms-form-grid">
            <TextField label="Google Search Console" value={draft.googleVerification} disabled={!editable} onChange={(event) => set({ googleVerification: event.target.value })} placeholder="google-site-verification code" help="Search Console → Settings → Ownership verification → HTML tag." />
            <TextField label="Bing Webmaster Tools" value={draft.bingVerification} disabled={!editable} onChange={(event) => set({ bingVerification: event.target.value })} placeholder="msvalidate.01 code" help="Bing Webmaster Tools → Settings → Site verification → Meta tag." />
            <TextField label="Yandex Webmaster" value={draft.yandexVerification} disabled={!editable} onChange={(event) => set({ yandexVerification: event.target.value })} placeholder="yandex-verification code" />
            <TextField label="Pinterest" value={draft.pinterestVerification} disabled={!editable} onChange={(event) => set({ pinterestVerification: event.target.value })} placeholder="p:domain_verify code" />
            <TextField label="Meta (Facebook domain verification)" value={draft.facebookVerification} disabled={!editable} onChange={(event) => set({ facebookVerification: event.target.value })} placeholder="facebook-domain-verification code" help="Meta Business Settings → Brand safety → Domains." />
          </div>
        </Card>
        {saveBar}
      </>}

      {tab === "tags" && <>
        {!editable && <Notice tone="info">You can read these settings but not change them.</Notice>}
        <Notice tone="info" title="Consent first">These tags load only after a visitor allows analytics in the cookie banner (when the banner is switched on) and never inside the CMS.</Notice>
        <Card title="Analytics and marketing tags" description="Paste the ID only, not the whole script.">
          <div className="cms-form-grid">
            <TextField label="Google Analytics 4 measurement ID" value={draft.ga4Id} disabled={!editable} onChange={(event) => set({ ga4Id: event.target.value })} placeholder="G-XXXXXXXXXX" />
            <TextField label="Google Tag Manager container ID" value={draft.gtmId} disabled={!editable} onChange={(event) => set({ gtmId: event.target.value })} placeholder="GTM-XXXXXXX" />
            <TextField label="Meta Pixel ID" value={draft.metaPixelId} disabled={!editable} onChange={(event) => set({ metaPixelId: event.target.value })} placeholder="123456789012345" />
            <TextField label="LinkedIn Insight Tag partner ID" value={draft.linkedinPartnerId} disabled={!editable} onChange={(event) => set({ linkedinPartnerId: event.target.value })} placeholder="1234567" />
            <TextField label="TikTok Pixel ID" value={draft.tiktokPixelId} disabled={!editable} onChange={(event) => set({ tiktokPixelId: event.target.value })} placeholder="CXXXXXXXXXXXXXXXXXXX" />
            <TextField label="Microsoft Clarity project ID" value={draft.clarityId} disabled={!editable} onChange={(event) => set({ clarityId: event.target.value })} placeholder="abcdefghij" />
          </div>
        </Card>
        {saveBar}
      </>}

      {tab === "platforms" && <>
        {!editable && <Notice tone="info">You can read these settings but not change them.</Notice>}
        <Card title="Platforms the company owns" description="Every website, profile and system that belongs to the company. These links also go into the structured data that search engines read about the organisation.">
          {draft.platforms.length === 0 && <p className="cms-quiet">No platforms added yet. Add each website, social profile, booking page, payment page or other system the company owns.</p>}
          <div className="cms-stack">
            {draft.platforms.map((platform, index) => <div key={index} className="cms-footer-col">
              <div className="cms-form-grid">
                <TextField label="Name" value={platform.name} disabled={!editable} maxLength={80} onChange={(event) => setPlatform(index, { name: event.target.value })} placeholder="Instagram" />
                <SelectField label="Kind" value={platform.kind} disabled={!editable} onChange={(event) => setPlatform(index, { kind: event.target.value })} options={[...SEO_PLATFORM_KINDS]} />
                <TextField label="Address (https://…)" value={platform.url} disabled={!editable} onChange={(event) => setPlatform(index, { url: event.target.value })} placeholder="https://instagram.com/thegatheringandco" />
                <TextField label="Note (optional)" value={platform.note ?? ""} disabled={!editable} maxLength={160} onChange={(event) => setPlatform(index, { note: event.target.value })} placeholder="Main company page" />
              </div>
              {editable && <div className="cms-row-tools">
                <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => { const items = [...draft.platforms]; [items[index - 1], items[index]] = [items[index], items[index - 1]]; set({ platforms: items }); }}>↑</button>
                <button type="button" aria-label="Move down" disabled={index === draft.platforms.length - 1} onClick={() => { const items = [...draft.platforms]; [items[index + 1], items[index]] = [items[index], items[index + 1]]; set({ platforms: items }); }}>↓</button>
                <button type="button" aria-label={`Remove ${platform.name || "platform"}`} onClick={() => set({ platforms: draft.platforms.filter((_, i) => i !== index) })}>Remove</button>
              </div>}
            </div>)}
          </div>
          {editable && draft.platforms.length < 40 && <Button size="sm" icon="+" onClick={() => set({ platforms: [...draft.platforms, { name: "", url: "", kind: "Owned website", note: "" }] })}>Add platform</Button>}
        </Card>
        <Card title="Systems that already work with the website" description="Each one switches on when its key or setting is in place.">
          <div className="cms-table-wrap"><table className="cms-table">
            <thead><tr><th>System</th><th>What it does</th><th>Where to set it up</th></tr></thead>
            <tbody>
              <tr><td><b>Google Search Console</b></td><td>Shows how Google lists the site</td><td>Site verification tab above</td></tr>
              <tr><td><b>Knowledge Hub &amp; GatherOS</b></td><td>Sends enquiries, applications and sign-ups to GatherOS; brings drafts back</td><td><a href="/admin?s=connections">Connections</a></td></tr>
              <tr><td><b>Paystack</b></td><td>Ticket and event payments</td><td>Convex key <code>PAYSTACK_SECRET_KEY</code></td></tr>
              <tr><td><b>Resend</b></td><td>Newsletter and enquiry emails</td><td>Convex keys <code>RESEND_API_KEY</code>, <code>ENQUIRY_FROM_EMAIL</code></td></tr>
              <tr><td><b>Sent</b></td><td>SMS and WhatsApp reminders</td><td>Convex keys <code>SENT_API_KEY</code>, <code>SENT_PROJECT_ID</code></td></tr>
              <tr><td><b>Chatwoot</b></td><td>Chat box on the website</td><td>Built in; loads after chat consent</td></tr>
              <tr><td><b>Cal.com / Calendly</b></td><td>Book a call button</td><td><a href="/admin?s=settings">Settings → Website details</a></td></tr>
              <tr><td><b>WhatsApp</b></td><td>WhatsApp chat button</td><td><a href="/admin?s=settings">Settings → Website details</a></td></tr>
              <tr><td><b>Social profiles</b></td><td>Links in the header, footer and company details for search engines</td><td><a href="/admin?s=settings">Settings → Website details</a> and the list above</td></tr>
            </tbody>
          </table></div>
        </Card>
        {saveBar}
      </>}
    </div>
  </div>;
}
