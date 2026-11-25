"use client";

import { useState } from "react";

type Person = { key: string; name: string; title: string; email: string; group: "team" | "shared" };

/** Team mailboxes, then the company's shared mailboxes. Titles for people still being confirmed can be typed in. */
const PEOPLE: Person[] = [
  { key: "jack", name: "Jack Sedah Jr.", title: "Founder & Chief Executive Officer", email: "jack@thegatheringandco.online", group: "team" },
  { key: "adrian", name: "Adrian Ebiachu", title: "Administration, Governance & Coordination Lead", email: "adrian@thegatheringandco.online", group: "team" },
  { key: "becky", name: "Rebecca Muiruri", title: "Director of Communications, Production & Public Relations", email: "becky@thegatheringandco.online", group: "team" },
  { key: "lavender", name: "Lavender Njenga", title: "", email: "lavender@thegatheringandco.online", group: "team" },
  { key: "loraine", name: "Loraine (LoLo) Sagini", title: "Head of Partnerships & Sponsorships", email: "loraine@thegatheringandco.online", group: "team" },
  { key: "marvin", name: "Marvin Denis Omondi Oyoo", title: "Director of Operations & Chief Technical Officer", email: "marvin@thegatheringandco.online", group: "team" },
  { key: "yvonne", name: "Yvonne Karanja", title: "", email: "yvonne@thegatheringandco.online", group: "team" },
  { key: "hello", name: "The Gathering & Co.", title: "General enquiries", email: "hello@thegatheringandco.online", group: "shared" },
  { key: "admin", name: "The Gathering & Co.", title: "Administration", email: "admin@thegatheringandco.online", group: "shared" },
  { key: "partnerships", name: "The Gathering & Co.", title: "Partnerships & Sponsorships", email: "partnerships@thegatheringandco.online", group: "shared" },
  { key: "operations", name: "The Gathering & Co.", title: "Operations", email: "operations@thegatheringandco.online", group: "shared" },
];

type Design = "classic" | "compact" | "banner";
const DESIGNS: { key: Design; label: string; hint: string }[] = [
  { key: "classic", label: "Classic", hint: "Logo on top, details below. The everyday signature." },
  { key: "compact", label: "Compact", hint: "Circular mark beside your details. Good for replies and phones." },
  { key: "banner", label: "Banner", hint: "A navy brand block. Best for the shared company mailboxes." },
];

const SITE = "https://thegatheringandco.online";
const A = `${SITE}/brand/signature`;
const KIT = "/downloads/the-gathering-and-co-signature-kit.zip";
const NAVY = "#1F3954";
const GREEN = "#33CC7A";
const GREEN_TEXT = "#17A35E";
const FONT = "Montserrat,Arial,Helvetica,sans-serif";

type Details = { name: string; title: string; email: string; phone: string; shared: boolean };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function contactLine(p: Details, linkColor: string, siteColor: string) {
  const phone = p.phone.trim();
  const tel = phone.replace(/[^+\d]/g, "");
  return `<a href="mailto:${esc(p.email)}" style="color:${linkColor};text-decoration:none">${esc(p.email)}</a>${phone ? ` &nbsp;·&nbsp; <a href="tel:${esc(tel)}" style="color:${linkColor};text-decoration:none">${esc(phone)}</a>` : ""} &nbsp;·&nbsp; <a href="${SITE}" style="color:${siteColor};text-decoration:none;font-weight:700">thegatheringandco.online</a>`;
}
/** A shared mailbox signs as the team; a person signs with their title and the company. */
const titleLine = (p: Details) => (p.shared ? esc(p.title || "General enquiries") : `${esc(p.title || "Your title")} · The Gathering &amp; Co.`);

/** Email-safe signature HTML: tables, inline styles, hosted images. */
function signatureHtml(p: Details, design: Design) {
  const name = esc(p.name || "Your name");
  if (design === "compact") {
    return `<table cellpadding="0" cellspacing="0" border="0" style="font-family:${FONT};color:${NAVY};border-collapse:collapse"><tr>
<td style="padding:0 14px 0 0;vertical-align:middle"><img src="${A}/gathering-and-co-signature-mark-small.png" alt="The Gathering &amp; Co." width="60" height="60" style="display:block;width:60px;height:60px;border:0"></td>
<td style="border-left:3px solid ${GREEN};padding:2px 0 2px 14px;vertical-align:middle">
<div style="font-size:15px;line-height:20px;font-weight:700;color:${NAVY}">${name}</div>
<div style="font-size:12px;line-height:18px;color:#3E4C5E">${titleLine(p)}</div>
<div style="font-size:12px;line-height:18px;color:#3E4C5E;padding-top:4px">${contactLine(p, NAVY, GREEN_TEXT)}</div>
</td></tr></table>`;
  }
  if (design === "banner") {
    return `<table cellpadding="0" cellspacing="0" border="0" width="460" style="font-family:${FONT};border-collapse:collapse;width:460px">
<tr><td style="background:${NAVY};padding:16px 20px 12px 20px;border-bottom:3px solid ${GREEN}"><img src="${A}/gathering-and-co-signature-logo-navy.png" alt="The Gathering &amp; Co." width="150" height="59" style="display:block;width:150px;height:59px;border:0"></td></tr>
<tr><td style="padding:12px 4px 0 4px;font-size:15px;line-height:20px;font-weight:700;color:${NAVY}">${name}</td></tr>
<tr><td style="padding:0 4px;font-size:12px;line-height:18px;color:#3E4C5E">${titleLine(p)}</td></tr>
<tr><td style="padding:6px 4px 0 4px;font-size:12px;line-height:18px;color:#3E4C5E">${contactLine(p, NAVY, GREEN_TEXT)}</td></tr>
<tr><td style="padding:8px 4px 0 4px;font-size:11px;line-height:16px;color:#6B7280">Good things happen when <span style="color:${GREEN_TEXT};font-weight:700">people come together.</span></td></tr>
</table>`;
  }
  return `<table cellpadding="0" cellspacing="0" border="0" style="font-family:${FONT};color:${NAVY};border-collapse:collapse">
<tr><td style="padding:0 0 10px 0"><img src="${A}/gathering-and-co-signature-logo.png" alt="The Gathering &amp; Co." width="176" height="69" style="display:block;width:176px;height:69px;border:0"></td></tr>
<tr><td style="border-top:2px solid ${GREEN};padding:10px 0 0 0;font-size:15px;line-height:20px;font-weight:700;color:${NAVY}">${name}</td></tr>
<tr><td style="font-size:12px;line-height:18px;color:#3E4C5E">${titleLine(p)}</td></tr>
<tr><td style="padding-top:6px;font-size:12px;line-height:18px;color:#3E4C5E">${contactLine(p, NAVY, GREEN_TEXT)}</td></tr>
<tr><td style="padding-top:8px;font-size:11px;line-height:16px;font-style:italic;color:#6B7280">Good things happen when people come together.</td></tr>
</table>`;
}

function signatureText(p: Details) {
  return [p.name, p.shared ? p.title : `${p.title} · The Gathering & Co.`, [p.email, p.phone.trim(), "thegatheringandco.online"].filter(Boolean).join(" · "), "Good things happen when people come together."].join("\n");
}

export default function SignatureStudio() {
  const [key, setKey] = useState("");
  const [design, setDesign] = useState<Design>("classic");
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [copied, setCopied] = useState<"" | "rich" | "html">("");

  const person = PEOPLE.find((p) => p.key === key);
  const shared = person?.group === "shared";
  const choose = (k: string) => {
    const p = PEOPLE.find((x) => x.key === k);
    setKey(k);
    setName(p?.name ?? "");
    setTitle(p?.title ?? "");
    setEmail(p?.email ?? "");
    if (p?.group === "shared") setDesign("banner");
    setCopied("");
  };
  const details: Details = { name, title, email: email || "yourname@thegatheringandco.online", phone, shared };
  const html = signatureHtml(details, design);

  const copyRich = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([signatureText(details)], { type: "text/plain" }) })]);
      setCopied("rich");
    } catch {
      // Older browsers: select the preview so the person can copy it themselves.
      const node = document.getElementById("signature-preview");
      if (node) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        document.execCommand("copy");
        setCopied("rich");
      }
    }
  };
  const copyHtml = async () => {
    try {
      await navigator.clipboard.writeText(html);
      setCopied("html");
    } catch {
      setCopied("");
    }
  };

  return <div className="signature-studio">
    <section className="signature-steps">
      <p className="eyebrow">How it works</p>
      <ol>
        <li><b>Choose your name</b>, or a company mailbox, and pick one of the three designs.</li>
        <li>Press <b>Copy signature</b>.</li>
        <li>Open <a href="https://workspace.siteboma.com" target="_blank" rel="noopener noreferrer">workspace.siteboma.com</a>, go to <b>Settings › Signature</b>, click in the box and paste.</li>
        <li>Keep both switches on and press <b>Save signature</b>.</li>
      </ol>
      <p className="signature-note">If the logo does not show after pasting, delete it, press the image button in SiteBoma’s toolbar and upload the logo from the signature kit.</p>
      <div className="signature-downloads">
        <a className="reference-pill" href={KIT} download>Download the signature kit (.zip)</a>
        <a className="reference-text-link" href="/brand/signature/gathering-and-co-signature-logo.png" download>Logo only (.png)</a>
      </div>
    </section>

    <section className="signature-builder">
      <div className="signature-form">
        <label>Who is it for?
          <select value={key} onChange={(e) => choose(e.target.value)}>
            <option value="">Choose…</option>
            <optgroup label="Team">
              {PEOPLE.filter((p) => p.group === "team").map((p) => <option key={p.key} value={p.key}>{p.name}{p.title ? "" : " (add your title)"}</option>)}
            </optgroup>
            <optgroup label="Company mailboxes">
              {PEOPLE.filter((p) => p.group === "shared").map((p) => <option key={p.key} value={p.key}>{p.email}</option>)}
            </optgroup>
          </select>
        </label>
        <fieldset className="signature-designs">
          <legend>Design</legend>
          {DESIGNS.map((d) => <label key={d.key} className={design === d.key ? "signature-design signature-design-on" : "signature-design"}>
            <input type="radio" name="design" value={d.key} checked={design === d.key} onChange={() => { setDesign(d.key); setCopied(""); }} />
            <span><b>{d.label}</b><small>{d.hint}</small></span>
          </label>)}
        </fieldset>
        <label>{shared ? "Name shown" : "Full name"}<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" /></label>
        <label>{shared ? "Team or desk" : "Title"}<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={shared ? "e.g. General enquiries" : "Your role or title"} /></label>
        <label>Company email<input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="yourname@thegatheringandco.online" /></label>
        <label>Phone (optional)<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+254 7XX XXX XXX" /></label>
      </div>
      <div className="signature-output">
        <p className="eyebrow">Preview</p>
        <div className="signature-card">
          <div id="signature-preview" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
        <div className="signature-actions">
          <button type="button" className="reference-pill" onClick={() => void copyRich()} disabled={!name}>{copied === "rich" ? "Copied. Now paste it in SiteBoma" : "Copy signature"}</button>
          <button type="button" className="reference-text-link" onClick={() => void copyHtml()} disabled={!name}>{copied === "html" ? "HTML copied" : "Copy as HTML"}</button>
        </div>
        {!name && <p className="signature-note">Choose a name or mailbox to fill in the details.</p>}
      </div>
    </section>
  </div>;
}
