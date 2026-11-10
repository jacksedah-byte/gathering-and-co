import Link from "next/link";
import type { Metadata } from "next";
import "../preview/preview.css";

export const metadata: Metadata = {
  title: "Brand kit | The Gathering & Co.",
  robots: { index: false, follow: false },
};

type Asset = { file: string; label: string; dark?: boolean; note?: string };

const LOGOS: { title: string; note: string; items: Asset[] }[] = [
  {
    title: "New colours: navy and green",
    note: "Interim recolour of the traced logo in the new brand colours, until the logo redesign is decided.",
    items: [
      { file: "logo-circle-navy", label: "Circular logo · navy" },
      { file: "logo-circle-white-green", label: "Circular logo · white and green", dark: true },
      { file: "logo-horizontal-navy", label: "Horizontal logo · navy" },
      { file: "logo-horizontal-white-green", label: "Horizontal logo · white and green", dark: true },
    ],
  },
  {
    title: "Original colours: black and gold",
    note: "Faithful traces of the supplied logo files.",
    items: [
      { file: "logo-circle", label: "Circular logo · black" },
      { file: "logo-circle-white", label: "Circular logo · white", dark: true },
      { file: "logo-horizontal", label: "Horizontal logo · black" },
      { file: "logo-horizontal-white", label: "Horizontal logo · white", dark: true },
    ],
  },
];

const ICONS: { file: string; label: string; size: string }[] = [
  { file: "icon-navy-green-512.png", label: "App icon", size: "512 × 512" },
  { file: "icon-navy-green-192.png", label: "App icon", size: "192 × 192" },
  { file: "apple-touch-icon-navy-green.png", label: "Apple touch icon", size: "180 × 180" },
  { file: "icon-navy-green-32.png", label: "Favicon", size: "32 × 32" },
  { file: "favicon-navy-green.ico", label: "Favicon (.ico)", size: "16, 32, 48" },
  { file: "icon-original-black-gold-512.png", label: "Original icon", size: "512 × 512" },
];

const COLOURS = [
  { name: "Navy", hex: "#1F3954", use: "Main brand colour, headings, buttons, text on light backgrounds", dark: true },
  { name: "Green", hex: "#33CC7A", use: "Accent, highlights, buttons on navy. Not for text on white (too light)", dark: false },
  { name: "Deep navy", hex: "#112236", use: "Dark backgrounds, footer", dark: true },
  { name: "Paper", hex: "#FAF5F0", use: "Warm page background", dark: false },
  { name: "Ink", hex: "#1B1411", use: "Body text", dark: true },
];

export default function BrandKitPage() {
  return <main className="pv-page">
    <header className="pv-head">
      <Link className="pv-back" href="/preview">← All preview links</Link>
      <p className="pv-kicker">The Gathering &amp; Co.</p>
      <h1>Brand kit</h1>
      <p className="pv-lead">Every logo, icon and colour currently in use. SVG files scale to any size; PNGs are 2000px wide with transparent backgrounds.</p>
      <a className="pv-button" href="/brand-kit/the-gathering-and-co-brand-kit.zip" download>Download everything (.zip, 2 MB)</a>
    </header>

    {LOGOS.map((group) => <section className="pv-section" key={group.title}>
      <h2>{group.title}</h2>
      <p className="pv-note">{group.note}</p>
      <div className="pv-grid">
        {group.items.map((item) => <figure className="pv-asset" key={item.file}>
          <div className={item.dark ? "pv-swatch pv-swatch-dark" : "pv-swatch"}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/brand-kit/${item.file}.svg`} alt={item.label} loading="lazy" />
          </div>
          <figcaption>
            <b>{item.label}</b>
            <span><a href={`/brand-kit/${item.file}.svg`} download>SVG</a><a href={`/brand-kit/${item.file}.png`} download>PNG</a></span>
          </figcaption>
        </figure>)}
      </div>
    </section>)}

    <section className="pv-section">
      <h2>Icons</h2>
      <p className="pv-note">Used for the browser tab, phone home screens and app shortcuts.</p>
      <div className="pv-grid pv-grid-small">
        {ICONS.map((icon) => <figure className="pv-asset" key={icon.file}>
          <div className="pv-swatch pv-swatch-check">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/brand-kit/${icon.file}`} alt={icon.label} loading="lazy" className="pv-icon" />
          </div>
          <figcaption><b>{icon.label}</b><span>{icon.size}<a href={`/brand-kit/${icon.file}`} download>Download</a></span></figcaption>
        </figure>)}
      </div>
    </section>

    <section className="pv-section">
      <h2>Link preview image</h2>
      <p className="pv-note">Shown when the website is shared on WhatsApp, LinkedIn, X and in messages. 1200 × 630.</p>
      <figure className="pv-asset pv-asset-wide">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand-kit/link-preview-1200x630.png" alt="Link preview image" loading="lazy" />
        <figcaption><b>link-preview-1200x630.png</b><span><a href="/brand-kit/link-preview-1200x630.png" download>Download</a></span></figcaption>
      </figure>
    </section>

    <section className="pv-section">
      <h2>Colours</h2>
      <div className="pv-colours">
        {COLOURS.map((colour) => <div className="pv-colour" key={colour.hex}>
          <span style={{ background: colour.hex, color: colour.dark ? "#fff" : "#112236" }}>{colour.hex}</span>
          <b>{colour.name}</b>
          <small>{colour.use}</small>
        </div>)}
      </div>
    </section>

    <section className="pv-section">
      <h2>Typography</h2>
      <div className="pv-type">
        <p className="pv-type-sample">Every gathering begins with a reason.</p>
        <p className="pv-note"><b>Host Grotesk</b> for headings, text and the CMS, free from Google Fonts. The script lettering in the logo is part of the artwork, not a font to type with.</p>
      </div>
    </section>
  </main>;
}
