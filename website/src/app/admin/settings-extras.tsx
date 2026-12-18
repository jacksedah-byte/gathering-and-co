"use client";

import type { CmsSiteExtras } from "../cms-content";
import CmsMediaField from "../cms-media-field";

type Props = { extras: CmsSiteExtras; onChange: (patch: Partial<CmsSiteExtras>) => void };

/** Start and end dates for the announcement bar. */
export function AnnouncementDates({ extras, onChange }: Props) {
  return (
    <>
      <label className="admin-field">
        Show from (optional)
        <input type="date" value={extras.announcementStart ?? ""} onChange={(e) => onChange({ announcementStart: e.target.value || undefined })} />
      </label>
      <label className="admin-field">
        Hide after (optional)
        <input type="date" value={extras.announcementEnd ?? ""} onChange={(e) => onChange({ announcementEnd: e.target.value || undefined })} />
      </label>
    </>
  );
}

/** Pop-up, floating contact button and search settings. */
export default function SettingsExtras({ extras, onChange, saving }: Props & { saving: boolean }) {
  return (
    <>
      <section className="admin-box">
        <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
          <div>
            <p className="admin-kicker">04 / POP-UP</p>
            <h2>A message that appears once</h2>
            <p>For a launch, an open call or an event registration. Visitors can close it, and it stays closed for the number of days you choose.</p>
          </div>
        </div>
        <div className="settings-grid">
          <label className="admin-toggle admin-field-span">
            <input type="checkbox" checked={!!extras.popupEnabled} onChange={(e) => onChange({ popupEnabled: e.target.checked })} />
            Show the pop-up
          </label>
          <label className="admin-field admin-field-span">
            Heading
            <input value={extras.popupTitle ?? ""} maxLength={120} onChange={(e) => onChange({ popupTitle: e.target.value })} placeholder="Registration is open" />
          </label>
          <label className="admin-field admin-field-span">
            Message
            <textarea rows={3} value={extras.popupBody ?? ""} maxLength={600} onChange={(e) => onChange({ popupBody: e.target.value })} />
          </label>
          <div className="admin-field-span">
            <CmsMediaField label="Image (optional)" kind="image" value={extras.popupImage} onChange={(popupImage) => onChange({ popupImage })} />
          </div>
          <label className="admin-field">
            Button label
            <input value={extras.popupButtonLabel ?? ""} maxLength={40} onChange={(e) => onChange({ popupButtonLabel: e.target.value })} placeholder="Register now" />
          </label>
          <label className="admin-field">
            Button link
            <input value={extras.popupButtonHref ?? ""} onChange={(e) => onChange({ popupButtonHref: e.target.value })} placeholder="/events/your-event" />
          </label>
          <label className="admin-field">
            Appear after (seconds)
            <input type="number" min={0} max={120} value={extras.popupDelaySeconds ?? 6} onChange={(e) => onChange({ popupDelaySeconds: Number(e.target.value) })} />
          </label>
          <label className="admin-field">
            Show again after (days)
            <input type="number" min={0} max={365} value={extras.popupFrequencyDays ?? 7} onChange={(e) => onChange({ popupFrequencyDays: Number(e.target.value) })} />
            <small>0 shows it on every visit.</small>
          </label>
          <label className="admin-field admin-field-span">
            Pages
            <input value={extras.popupPages ?? "all"} onChange={(e) => onChange({ popupPages: e.target.value })} placeholder="all" />
            <small>Type <b>all</b>, or paths separated by commas, e.g. <b>/, /events*, /partnerships</b>. A * at the end covers a whole section.</small>
          </label>
          <label className="admin-field">
            Show from (optional)
            <input type="date" value={extras.popupStart ?? ""} onChange={(e) => onChange({ popupStart: e.target.value || undefined })} />
          </label>
          <label className="admin-field">
            Hide after (optional)
            <input type="date" value={extras.popupEnd ?? ""} onChange={(e) => onChange({ popupEnd: e.target.value || undefined })} />
          </label>
        </div>
      </section>

      <section className="admin-box">
        <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
          <div>
            <p className="admin-kicker">05 / FLOATING CONTACT BUTTON</p>
            <h2>One tap to reach us</h2>
            <p>A small button in the corner of every page. It uses the WhatsApp number and booking link in Company profile.</p>
          </div>
        </div>
        <div className="settings-grid">
          <label className="admin-field admin-field-span">
            Show
            <select value={extras.floatingContact ?? "off"} onChange={(e) => onChange({ floatingContact: e.target.value as CmsSiteExtras["floatingContact"] })}>
              <option value="off">Nothing</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="booking">Book a call</option>
              <option value="both">WhatsApp and Book a call</option>
            </select>
          </label>
        </div>
      </section>

      <section className="admin-box">
        <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
          <div>
            <p className="admin-kicker">06 / WEBSITE SEARCH</p>
            <h2>Help visitors find things</h2>
            <p>The search page at <b>/search</b> covers services, experiences, events, insights, people, downloads and answers. This switch controls the Search link in the header and mobile menu.</p>
          </div>
        </div>
        <div className="settings-grid">
          <label className="admin-toggle admin-field-span">
            <input type="checkbox" checked={extras.searchEnabled !== false} onChange={(e) => onChange({ searchEnabled: e.target.checked })} />
            Show the Search link on the website
          </label>
        </div>
      </section>

      <section className="admin-box">
        <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
          <div>
            <p className="admin-kicker">07 / SEARCH ENGINES</p>
            <h2>How Google sees the site</h2>
            <p>Per-page titles, descriptions and the option to hide a page are in each page&apos;s SEO tab.</p>
          </div>
        </div>
        <div className="settings-grid">
          <label className="admin-field admin-field-span">
            Google Search Console verification code
            <input value={extras.searchConsoleCode ?? ""} onChange={(e) => onChange({ searchConsoleCode: e.target.value })} placeholder="Paste the code or the whole meta tag" />
            <small>In Search Console, choose the HTML tag method and paste it here. Then press Verify there.</small>
          </label>
          <label className="admin-toggle admin-field-span">
            <input type="checkbox" checked={extras.structuredData !== false} onChange={(e) => onChange({ structuredData: e.target.checked })} />
            Tell search engines who we are (organisation details, logo, contacts and social profiles)
          </label>
        </div>
        <div className="admin-form-actions" style={{ padding: "0 18px 18px" }}>
          <button className="admin-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save website settings"}</button>
        </div>
      </section>
    </>
  );
}
