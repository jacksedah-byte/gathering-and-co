"use client";

import type { CmsSiteExtras } from "../cms-content";
import CmsMediaField from "../cms-media-field";
import { useState } from "react";
import { nairobiDay, SEASON_THEMES, seasonIsOn, seasonList, seasonPreset, type CmsSeason, type SeasonTheme } from "../seasons";
import { useNow } from "./cms-ui";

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

/** Holidays and occasions: the homepage hero, its decoration and the logo hat, each between its dates. */
export function SeasonsSettings({ extras, onChange }: Props) {
  const seasons = seasonList(extras);
  const nowMs = useNow();
  const today = nowMs ? nairobiDay(nowMs) : null;
  const isOn = (s: CmsSeason) => (today ? seasonIsOn(s, today) : false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState<SeasonTheme>("new-year");
  const save = (next: CmsSeason[]) => onChange({ seasons: next });
  const patch = (id: string, p: Partial<CmsSeason>) => save(seasons.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const add = () => {
    let n = seasons.length + 1;
    while (seasons.some((x) => x.id === `${adding}-${n}`)) n++;
    const season = seasonPreset(adding, `${adding}-${n}`);
    save([...seasons, season]);
    setOpenId(season.id);
  };
  const remove = (id: string) => {
    if (!window.confirm("Delete this season? Its words and dates are removed when you save.")) return;
    save(seasons.filter((s) => s.id !== id));
  };
  const move = (id: string, dir: -1 | 1) => {
    const i = seasons.findIndex((s) => s.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= seasons.length) return;
    const next = [...seasons];
    [next[i], next[j]] = [next[j], next[i]];
    save(next);
  };
  const live = seasons.find(isOn);
  return (
    <section className="admin-box">
      <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
        <div>
          <p className="admin-kicker">SEASONS</p>
          <h2>Holidays and occasions</h2>
          <p>While a season is on, the homepage opens with its hero and decoration, and the logo can wear a holiday hat. Set the dates once and it switches itself on and off. If two overlap, the higher one in the list wins. {live ? <strong>On now: {live.name}.</strong> : "Nothing is on today."}</p>
        </div>
      </div>
      <div style={{ padding: "8px 18px 18px", display: "grid", gap: 10 }}>
        {seasons.length === 0 && <p className="admin-note">No seasons yet. Add one below.</p>}
        {seasons.map((s, index) => {
          const on = isOn(s);
          const open = openId === s.id;
          return (
            <div key={s.id} style={{ border: "1px solid rgba(31,57,84,.18)", borderRadius: 10, overflow: "hidden" }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "10px 12px", background: on ? "rgba(51,204,122,.10)" : "transparent" }}>
                <button type="button" className="admin-secondary" aria-expanded={open} onClick={() => setOpenId(open ? null : s.id)} style={{ flex: "1 1 220px", textAlign: "left" }}>
                  <strong>{s.name}</strong>{" "}
                  <span style={{ opacity: 0.75 }}>· {SEASON_THEMES.find((t) => t.value === s.theme)?.label ?? s.theme} · {s.start || "any start"} → {s.end || "no end"}</span>
                </button>
                <span style={{ fontSize: 12, fontWeight: 700, color: on ? "#167A47" : s.enabled ? "#7A4B00" : "#6B7785" }}>{on ? "ON NOW" : s.enabled ? "SCHEDULED" : "OFF"}</span>
                <a className="admin-secondary" href={`/?season=${encodeURIComponent(s.id)}`} target="_blank" rel="noreferrer">Preview</a>
                <button type="button" className="admin-secondary" aria-label={`Move ${s.name} up`} disabled={index === 0} onClick={() => move(s.id, -1)}>↑</button>
                <button type="button" className="admin-secondary" aria-label={`Move ${s.name} down`} disabled={index === seasons.length - 1} onClick={() => move(s.id, 1)}>↓</button>
              </div>
              {open && (
                <div className="settings-grid" style={{ borderTop: "1px solid rgba(31,57,84,.12)" }}>
                  <label className="admin-toggle admin-field-span"><input type="checkbox" checked={s.enabled} onChange={(e) => patch(s.id, { enabled: e.target.checked })} /> Switched on (shows between the dates below)</label>
                  <label className="admin-field">Name (for you)<input value={s.name} maxLength={80} onChange={(e) => patch(s.id, { name: e.target.value })} /></label>
                  <label className="admin-field">Decoration
                    <select value={s.theme} onChange={(e) => patch(s.id, { theme: e.target.value as SeasonTheme })}>{SEASON_THEMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
                    <small>{SEASON_THEMES.find((t) => t.value === s.theme)?.hint}</small>
                  </label>
                  <label className="admin-field">Starts (Nairobi)<input type="date" value={s.start ?? ""} onChange={(e) => patch(s.id, { start: e.target.value || undefined })} /></label>
                  <label className="admin-field">Ends, inclusive<input type="date" value={s.end ?? ""} onChange={(e) => patch(s.id, { end: e.target.value || undefined })} /></label>
                  <label className="admin-toggle"><input type="checkbox" checked={s.heroEnabled} onChange={(e) => patch(s.id, { heroEnabled: e.target.checked })} /> Replace the homepage hero</label>
                  <label className="admin-toggle"><input type="checkbox" checked={s.logoAccent === "santa-hat"} onChange={(e) => patch(s.id, { logoAccent: e.target.checked ? "santa-hat" : "none" })} /> Holiday hat on the logo</label>
                  <label className="admin-field admin-field-span">Small line above the headline<input value={s.kicker} maxLength={80} onChange={(e) => patch(s.id, { kicker: e.target.value })} /></label>
                  <label className="admin-field">Headline<input value={s.headline} maxLength={80} onChange={(e) => patch(s.id, { headline: e.target.value })} /></label>
                  <label className="admin-field">Headline, second line in colour<input value={s.highlight} maxLength={80} onChange={(e) => patch(s.id, { highlight: e.target.value })} /></label>
                  <label className="admin-field admin-field-span">Message<textarea rows={3} value={s.body} maxLength={500} onChange={(e) => patch(s.id, { body: e.target.value })} /></label>
                  <label className="admin-field">Main button<input value={s.primaryLabel} maxLength={50} onChange={(e) => patch(s.id, { primaryLabel: e.target.value })} /></label>
                  <label className="admin-field">Main button link<input value={s.primaryHref} onChange={(e) => patch(s.id, { primaryHref: e.target.value })} placeholder="/events" /></label>
                  <label className="admin-field">Second button<input value={s.secondaryLabel} maxLength={50} onChange={(e) => patch(s.id, { secondaryLabel: e.target.value })} /></label>
                  <label className="admin-field">Second button link<input value={s.secondaryHref} onChange={(e) => patch(s.id, { secondaryHref: e.target.value })} placeholder="mailto:hello@thegatheringandco.online" /></label>
                  <label className="admin-field">Notice title (optional)<input value={s.noticeTitle} maxLength={60} onChange={(e) => patch(s.id, { noticeTitle: e.target.value })} placeholder="Holiday hours." /></label>
                  <label className="admin-field">Notice<textarea rows={2} value={s.noticeBody} maxLength={300} onChange={(e) => patch(s.id, { noticeBody: e.target.value })} /></label>
                  <label className="admin-field">In the circle: small line<input value={s.badgeTop} maxLength={40} onChange={(e) => patch(s.id, { badgeTop: e.target.value })} /></label>
                  <label className="admin-field">In the circle: main words<input value={s.badgeTitle} maxLength={60} onChange={(e) => patch(s.id, { badgeTitle: e.target.value })} /></label>
                  <label className="admin-field admin-field-span">In the circle: closing line<input value={s.badgeNote} maxLength={80} onChange={(e) => patch(s.id, { badgeNote: e.target.value })} /></label>
                  <div className="admin-field-span" style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                    <small>Words in [brackets] are placeholders: replace them before switching the season on. Remember to save.</small>
                    <button type="button" className="admin-secondary" onClick={() => remove(s.id)}>Delete season</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginTop: 6 }}>
          <label className="admin-field" style={{ flex: "1 1 260px", margin: 0 }}>Add a season from
            <select value={adding} onChange={(e) => setAdding(e.target.value as SeasonTheme)}>{SEASON_THEMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
          </label>
          <button type="button" className="admin-primary" onClick={add} style={{ alignSelf: "flex-end" }}>Add season</button>
        </div>
      </div>
    </section>
  );
}
