"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { DEFAULT_SITE_SETTINGS, type CmsSiteExtras, type CmsSiteSettings } from "../cms-content";
import SettingsExtras, { AnnouncementDates, ClosingCtaSettings, SeasonsSettings } from "./settings-extras";

export default function SettingsPanel() {
  const remote = useQuery(api.cms.getAdminSiteSettings);
  const saveSettings = useMutation(api.cms.saveSiteSettings);
  const [settings, setSettings] = useState<CmsSiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  if (remote && loadedAt === null) {
    setLoadedAt(remote.updatedAt);
    setSettings({
      companyName: remote.companyName,
      tagline: remote.tagline,
      email: remote.email,
      partnershipsEmail: remote.partnershipsEmail ?? DEFAULT_SITE_SETTINGS.partnershipsEmail,
      whatsappNumber: remote.whatsappNumber ?? "",
      bookingUrl: remote.bookingUrl ?? "",
      streetAddress: remote.streetAddress ?? "",
      phone: remote.phone,
      location: remote.location,
      hours: remote.hours,
      socials: remote.socials,
      announcementEnabled: remote.announcementEnabled,
      announcementText: remote.announcementText,
      announcementHref: remote.announcementHref,
      announcementLabel: remote.announcementLabel,
      newsletterEnabled: remote.newsletterEnabled,
      newsletterHeading: remote.newsletterHeading,
      newsletterCopy: remote.newsletterCopy,
      newsletterSuccess: remote.newsletterSuccess,
      extras: remote.extras ?? {},
    });
  }

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const setExtras = (patch: Partial<CmsSiteExtras>) => setSettings((current) => ({ ...current, extras: { ...(current.extras ?? {}), ...patch } }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await saveSettings({ settings });
      setNotice("Website settings saved and published.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const updateSocial = (index: number, patch: Partial<CmsSiteSettings["socials"][number]>) => {
    setSettings({
      ...settings,
      socials: settings.socials.map((social, position) =>
        position === index ? { ...social, ...patch } : social,
      ),
    });
  };

  return (
    <>
      {error && (
        <div className="form-error" role="alert" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}
      {notice && (
        <div className="admin-note" role="status" style={{ marginBottom: 16 }}>
          {notice}
        </div>
      )}

      <form className="admin-panel-stack" onSubmit={submit}>
        <section className="admin-box">
          <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
            <div>
              <p className="admin-kicker">01 / COMPANY PROFILE</p>
              <h2>Who visitors are reaching</h2>
            </div>
          </div>
          <div className="settings-grid">
            <label className="admin-field">
              Company name
              <input
                value={settings.companyName}
                onChange={(event) => setSettings({ ...settings, companyName: event.target.value })}
              />
            </label>
            <label className="admin-field">
              Primary location
              <input
                value={settings.location}
                onChange={(event) => setSettings({ ...settings, location: event.target.value })}
              />
            </label>
            <label className="admin-field">
              General enquiries email
              <input
                type="email"
                value={settings.email}
                onChange={(event) => setSettings({ ...settings, email: event.target.value })}
                placeholder="hello@thegatheringandco.online"
              />
            </label>
            <label className="admin-field">
              Partnerships email
              <input
                type="email"
                value={settings.partnershipsEmail}
                onChange={(event) => setSettings({ ...settings, partnershipsEmail: event.target.value })}
                placeholder="partnerships@thegatheringandco.online"
              />
            </label>
            <label className="admin-field">
              Phone number
              <input
                value={settings.phone}
                onChange={(event) => setSettings({ ...settings, phone: event.target.value })}
                placeholder="+254 …"
              />
            </label>
            <label className="admin-field">
              WhatsApp number
              <input
                inputMode="tel"
                value={settings.whatsappNumber}
                onChange={(event) => setSettings({ ...settings, whatsappNumber: event.target.value })}
                placeholder="+254 7xx xxx xxx"
              />
              <small>Shows a WhatsApp chat button on every page. Leave empty to hide it.</small>
            </label>
            <label className="admin-field">
              Call booking link
              <input
                type="url"
                value={settings.bookingUrl}
                onChange={(event) => setSettings({ ...settings, bookingUrl: event.target.value })}
                placeholder="https://cal.com/… or https://calendly.com/…"
              />
              <small>Adds “Book a call” next to “Start a project”. Leave empty to hide it.</small>
            </label>
            <label className="admin-field">
              Street address
              <input
                value={settings.streetAddress}
                onChange={(event) => setSettings({ ...settings, streetAddress: event.target.value })}
                placeholder="Building, street, area"
              />
              <small>Used for Google business details. Shown on the contact page when set.</small>
            </label>
            <label className="admin-field">
              Opening hours
              <input
                value={settings.hours}
                onChange={(event) => setSettings({ ...settings, hours: event.target.value })}
              />
            </label>
            <label className="admin-field">
              Tagline
              <input
                value={settings.tagline}
                onChange={(event) => setSettings({ ...settings, tagline: event.target.value })}
              />
            </label>
            <div className="admin-field admin-field-span">
              <span>Social links</span>
              <div className="social-repeater">
                {settings.socials.map((social, index) => (
                  <div className="social-repeater-row" key={`social-${index}`}>
                    <input
                      aria-label={`Social label ${index + 1}`}
                      value={social.label}
                      onChange={(event) => updateSocial(index, { label: event.target.value })}
                      placeholder="Instagram"
                    />
                    <input
                      aria-label={`Social URL ${index + 1}`}
                      value={social.href}
                      onChange={(event) => updateSocial(index, { href: event.target.value })}
                      placeholder="https://instagram.com/…"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          socials: settings.socials.filter((_, position) => position !== index),
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {settings.socials.length < 8 && (
                  <button
                    type="button"
                    className="admin-secondary"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        socials: [...settings.socials, { label: "", href: "" }],
                      })
                    }
                  >
                    + Add social link
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="admin-box">
          <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
            <div>
              <p className="admin-kicker">02 / ANNOUNCEMENT BAR</p>
              <h2>A line above the header</h2>
              <p>Use it for launches, ticket windows or partnership news.</p>
            </div>
          </div>
          <div className="settings-grid">
            <label className="admin-toggle admin-field-span">
              <input
                type="checkbox"
                checked={settings.announcementEnabled}
                onChange={(event) =>
                  setSettings({ ...settings, announcementEnabled: event.target.checked })
                }
              />
              Show the announcement bar across the public site
            </label>
            <label className="admin-field admin-field-span">
              Message
              <input
                value={settings.announcementText}
                onChange={(event) =>
                  setSettings({ ...settings, announcementText: event.target.value })
                }
                maxLength={160}
                placeholder="The Gathering Summit — expressions of interest are open."
              />
            </label>
            <label className="admin-field">
              Link URL
              <input
                value={settings.announcementHref}
                onChange={(event) =>
                  setSettings({ ...settings, announcementHref: event.target.value })
                }
                placeholder="/contact"
              />
            </label>
            <label className="admin-field">
              Link label
              <input
                value={settings.announcementLabel}
                onChange={(event) =>
                  setSettings({ ...settings, announcementLabel: event.target.value })
                }
                placeholder="Read more"
              />
            </label>
            <AnnouncementDates extras={settings.extras ?? {}} onChange={setExtras} />
          </div>
        </section>

        <section className="admin-box">
          <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
            <div>
              <p className="admin-kicker">03 / NEWSLETTER</p>
              <h2>The audience you are building</h2>
              <p>Subscriptions appear in the Subscribers section and are stored in Convex.</p>
            </div>
          </div>
          <div className="settings-grid">
            <label className="admin-toggle admin-field-span">
              <input
                type="checkbox"
                checked={settings.newsletterEnabled}
                onChange={(event) =>
                  setSettings({ ...settings, newsletterEnabled: event.target.checked })
                }
              />
              Show the newsletter signup in the site footer
            </label>
            <label className="admin-field">
              Heading
              <input
                value={settings.newsletterHeading}
                onChange={(event) =>
                  setSettings({ ...settings, newsletterHeading: event.target.value })
                }
              />
            </label>
            <label className="admin-field">
              Success message
              <input
                value={settings.newsletterSuccess}
                onChange={(event) =>
                  setSettings({ ...settings, newsletterSuccess: event.target.value })
                }
              />
            </label>
            <label className="admin-field admin-field-span">
              Supporting copy
              <textarea
                rows={2}
                value={settings.newsletterCopy}
                onChange={(event) =>
                  setSettings({ ...settings, newsletterCopy: event.target.value })
                }
              />
            </label>
          </div>
          <div className="admin-form-actions" style={{ padding: "0 18px 18px" }}>
            <button className="admin-primary" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save website settings"}
            </button>
          </div>
        </section>
        <SeasonsSettings extras={settings.extras ?? {}} onChange={setExtras} />
        <ClosingCtaSettings extras={settings.extras ?? {}} onChange={setExtras} />
        <SettingsExtras extras={settings.extras ?? {}} onChange={setExtras} saving={saving} />
      </form>
    </>
  );
}
