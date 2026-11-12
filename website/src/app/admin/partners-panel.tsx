"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import CmsMediaField from "../cms-media-field";
import { useCmsMediaUrl } from "../cms-media";
import {
  DEFAULT_PARTNER_SETTINGS,
  PARTNER_TIERS,
  type CmsPartnerSettings,
  type PartnerTier,
} from "../cms-content";

type PartnerDoc = {
  _id: Id<"partners">;
  name: string;
  tier: PartnerTier;
  logo?: string;
  url?: string;
  description?: string;
  order: number;
  published: boolean;
  featured: boolean;
};

type PartnerDraft = {
  id?: Id<"partners">;
  name: string;
  tier: PartnerTier;
  logo: string;
  url: string;
  description: string;
  order: number;
  published: boolean;
  featured: boolean;
};

const emptyPartner: PartnerDraft = {
  name: "",
  tier: "Community partner",
  logo: "",
  url: "",
  description: "",
  order: 0,
  published: true,
  featured: false,
};

function PartnerAvatar({ logo, name }: { logo?: string; name: string }) {
  const url = useCmsMediaUrl(logo);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
  return (
    <span className="partner-admin-mark">
      {url ? <img src={url} alt="" /> : initials || "P"}
    </span>
  );
}

export default function PartnersPanel() {
  const partners = useQuery(api.cms.listPartners) as PartnerDoc[] | undefined;
  const remoteSettings = useQuery(api.cms.getAdminPartnerSettings);
  const savePartner = useMutation(api.cms.savePartner);
  const deletePartner = useMutation(api.cms.deletePartner);
  const movePartner = useMutation(api.cms.movePartner);
  const saveSettings = useMutation(api.cms.savePartnerSettings);
  const [settings, setSettings] = useState<CmsPartnerSettings>(DEFAULT_PARTNER_SETTINGS);
  const [settingsLoadedAt, setSettingsLoadedAt] = useState<number | null>(null);
  const [draft, setDraft] = useState<PartnerDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  if (remoteSettings && settingsLoadedAt === null) {
    setSettingsLoadedAt(remoteSettings.updatedAt);
    setSettings({
      enabled: remoteSettings.enabled,
      eyebrow: remoteSettings.eyebrow,
      heading: remoteSettings.heading,
      intro: remoteSettings.intro,
      speedSeconds: remoteSettings.speedSeconds,
      direction: remoteSettings.direction,
      pauseOnHover: remoteSettings.pauseOnHover,
      grayscale: remoteSettings.grayscale,
      showTier: remoteSettings.showTier,
    });
  }

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  };

  const startNew = () => {
    const nextOrder = partners?.length
      ? Math.max(...partners.map((partner) => partner.order)) + 1
      : 1;
    setDraft({ ...emptyPartner, order: nextOrder });
  };

  const startEdit = (partner: PartnerDoc) => {
    setDraft({
      id: partner._id,
      name: partner.name,
      tier: partner.tier,
      logo: partner.logo ?? "",
      url: partner.url ?? "",
      description: partner.description ?? "",
      order: partner.order,
      published: partner.published,
      featured: partner.featured,
    });
  };

  const submitPartner = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || !draft.name.trim()) return;
    setSaving(true);
    try {
      await savePartner({
        partner: {
          id: draft.id,
          name: draft.name,
          tier: draft.tier,
          logo: draft.logo || undefined,
          url: draft.url || undefined,
          description: draft.description || undefined,
          order: Number(draft.order) || 0,
          published: draft.published,
          featured: draft.featured,
        },
      });
      setDraft(null);
      flash("Partner saved. The homepage carousel updates automatically.");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Unable to save this partner.");
    } finally {
      setSaving(false);
    }
  };

  const submitSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await saveSettings({ settings });
      flash("Carousel settings saved.");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Unable to save carousel settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="admin-page-title">
        <div>
          <p className="admin-kicker">HOMEPAGE · SOCIAL PROOF</p>
          <h1>Sponsors &amp; partners</h1>
          <p className="admin-title-sub">
            Manage the auto-scrolling partner carousel that appears on the homepage.
          </p>
        </div>
        <div className="admin-subhead-actions">
          <button className="admin-primary" type="button" onClick={startNew}>
            + Add partner
          </button>
        </div>
      </div>

      <div className="preview-notice">
        <span>i</span>
        <p>
          <b>Published partners scroll automatically</b> on the homepage. Set the type to
          <b> Client</b> or <b>Collaborator</b> to show a logo under “Organisations we have worked
          with” on the homepage and Experiences page instead.
        </p>
      </div>

      <div className="admin-panel-stack">
        <section className="admin-box">
          <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
            <div>
              <p className="admin-kicker">01 / CAROUSEL BEHAVIOUR</p>
              <h2>How the carousel appears</h2>
              <p>Changes apply to the public homepage immediately after saving.</p>
            </div>
            <span className="status-chip status-published">
              {settings.enabled ? "Visible" : "Hidden"}
            </span>
          </div>
          <form className="admin-form-grid" onSubmit={submitSettings}>
            <label className="admin-toggle admin-field-span">
              <input
                type="checkbox"
                checked={settings.enabled}
                onChange={(event) => setSettings({ ...settings, enabled: event.target.checked })}
              />
              Show the partner carousel on the homepage
            </label>
            <label>
              Eyebrow label
              <input
                value={settings.eyebrow}
                onChange={(event) => setSettings({ ...settings, eyebrow: event.target.value })}
                placeholder="06 / In good company"
              />
            </label>
            <label>
              Heading
              <input
                value={settings.heading}
                onChange={(event) => setSettings({ ...settings, heading: event.target.value })}
                placeholder="The people who help make the room."
              />
            </label>
            <label className="admin-field-span">
              Introduction
              <textarea
                rows={2}
                value={settings.intro}
                onChange={(event) => setSettings({ ...settings, intro: event.target.value })}
              />
            </label>
            <label>
              Scroll speed (seconds per loop)
              <input
                type="number"
                min={8}
                max={120}
                value={settings.speedSeconds}
                onChange={(event) =>
                  setSettings({ ...settings, speedSeconds: Number(event.target.value) })
                }
              />
              <small>Lower is faster. 24–80 seconds is a calm, readable pace.</small>
            </label>
            <label>
              Direction
              <select
                value={settings.direction}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    direction: event.target.value as CmsPartnerSettings["direction"],
                  })
                }
              >
                <option value="left">Scroll left</option>
                <option value="right">Scroll right</option>
              </select>
            </label>
            <label className="admin-toggle">
              <input
                type="checkbox"
                checked={settings.pauseOnHover}
                onChange={(event) =>
                  setSettings({ ...settings, pauseOnHover: event.target.checked })
                }
              />
              Pause when a visitor hovers or focuses
            </label>
            <label className="admin-toggle">
              <input
                type="checkbox"
                checked={settings.grayscale}
                onChange={(event) => setSettings({ ...settings, grayscale: event.target.checked })}
              />
              Show partner marks in monochrome
            </label>
            <label className="admin-toggle">
              <input
                type="checkbox"
                checked={settings.showTier}
                onChange={(event) => setSettings({ ...settings, showTier: event.target.checked })}
              />
              Show partner tier in the carousel
            </label>
            <div className="admin-form-actions">
              {notice && <span role="status">{notice}</span>}
              <button className="admin-primary" type="submit" disabled={saving}>
                Save carousel settings
              </button>
            </div>
          </form>
        </section>

        {draft && (
          <section className="admin-box">
            <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
              <div>
                <p className="admin-kicker">02 / PARTNER</p>
                <h2>{draft.id ? "Edit partner" : "Add a partner or sponsor"}</h2>
                <p>Logos are stored in Convex file storage.</p>
              </div>
              <button className="admin-secondary" type="button" onClick={() => setDraft(null)}>
                Close
              </button>
            </div>
            <form className="admin-form-grid" onSubmit={submitPartner}>
              <label>
                Partner name
                <input
                  required
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  placeholder="Organisation name"
                />
              </label>
              <label>
                Tier
                <select
                  value={draft.tier}
                  onChange={(event) =>
                    setDraft({ ...draft, tier: event.target.value as PartnerTier })
                  }
                >
                  {PARTNER_TIERS.map((tier) => (
                    <option key={tier}>{tier}</option>
                  ))}
                </select>
              </label>
              <label>
                Website or page URL
                <input
                  value={draft.url}
                  onChange={(event) => setDraft({ ...draft, url: event.target.value })}
                  placeholder="https://partner.example or /pages/partner"
                />
              </label>
              <label>
                Display order
                <input
                  type="number"
                  value={draft.order}
                  onChange={(event) => setDraft({ ...draft, order: Number(event.target.value) })}
                />
              </label>
              <label className="admin-field-span">
                Short description
                <input
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                  placeholder="What this partnership makes possible"
                />
              </label>
              <div className="admin-field-span">
                <CmsMediaField
                  label="Partner logo"
                  kind="image"
                  value={draft.logo}
                  onChange={(logo) => setDraft({ ...draft, logo })}
                  helpText="A transparent PNG works best. Leave blank for a typographic monogram."
                />
              </div>
              <label className="admin-toggle">
                <input
                  type="checkbox"
                  checked={draft.published}
                  onChange={(event) => setDraft({ ...draft, published: event.target.checked })}
                />
                Published on the homepage
              </label>
              <label className="admin-toggle">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(event) => setDraft({ ...draft, featured: event.target.checked })}
                />
                Featured partner
              </label>
              <div className="admin-form-actions">
                <button className="admin-secondary" type="button" onClick={() => setDraft(null)}>
                  Cancel
                </button>
                <button className="admin-primary" type="submit" disabled={saving}>
                  {draft.id ? "Save partner" : "Add partner"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="admin-box">
          <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
            <div>
              <p className="admin-kicker">03 / DIRECTORY</p>
              <h2>All partners and sponsors</h2>
              <p>
                {partners?.length ?? 0} total ·{" "}
                {partners?.filter((partner) => partner.published).length ?? 0} published
              </p>
            </div>
            <button className="admin-secondary" type="button" onClick={startNew}>
              + Add partner
            </button>
          </div>
          <div className="partner-admin-list">
            {partners === undefined ? (
              <div className="partner-admin-empty">Loading partners…</div>
            ) : partners.length === 0 ? (
              <div className="partner-admin-empty">
                No partners yet. Add your first sponsor or partner to start the carousel.
              </div>
            ) : (
              partners.map((partner, index) => (
                <div className="partner-admin-row" key={partner._id}>
                  <PartnerAvatar logo={partner.logo} name={partner.name} />
                  <span className="partner-admin-name">
                    <b>{partner.name}</b>
                    <small>{partner.description || partner.url || "No description"}</small>
                  </span>
                  <span className="partner-admin-tier">{partner.tier}</span>
                  <span className="partner-admin-order">
                    <button
                      type="button"
                      aria-label={`Move ${partner.name} up`}
                      disabled={index === 0}
                      onClick={() => void movePartner({ id: partner._id, direction: "up" })}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${partner.name} down`}
                      disabled={index === partners.length - 1}
                      onClick={() => void movePartner({ id: partner._id, direction: "down" })}
                    >
                      ↓
                    </button>
                  </span>
                  <span
                    className={`status-chip status-${partner.published ? "published" : "draft"}`}
                  >
                    {partner.published ? "Published" : "Draft"}
                  </span>
                  <span className="partner-admin-row-actions">
                    <button type="button" onClick={() => startEdit(partner)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="row-delete-action"
                      onClick={() => {
                        if (window.confirm(`Remove ${partner.name} from the carousel?`)) {
                          void deletePartner({ id: partner._id }).catch((error: unknown) =>
                            window.alert(
                              error instanceof Error ? error.message : "Unable to delete partner.",
                            ),
                          );
                        }
                      }}
                    >
                      Delete
                    </button>
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </>
  );
}
