"use client";

import { useState } from "react";

type Person = { key: string; name: string; title: string; email: string };

/** The team's company mailboxes. Titles for people still being confirmed can be typed in. */
const TEAM: Person[] = [
  { key: "jack", name: "Jack Sedah Jr.", title: "Founder & Chief Executive Officer", email: "jack@thegatheringandco.online" },
  { key: "adrian", name: "Adrian Ebiachu", title: "Administration, Governance & Coordination Lead", email: "adrian@thegatheringandco.online" },
  { key: "becky", name: "Rebecca Muiruri", title: "Director of Communications, Production & Public Relations", email: "becky@thegatheringandco.online" },
  { key: "lavender", name: "Lavender Njenga", title: "", email: "lavender@thegatheringandco.online" },
  { key: "loraine", name: "Loraine (LoLo) Sagini", title: "Head of Partnerships & Sponsorships", email: "loraine@thegatheringandco.online" },
  { key: "marvin", name: "Marvin Denis Omondi Oyoo", title: "Director of Operations & Chief Technical Officer", email: "marvin@thegatheringandco.online" },
  { key: "yvonne", name: "Yvonne Karanja", title: "", email: "yvonne@thegatheringandco.online" },
];

const SITE = "https://thegatheringandco.online";
const LOGO = `${SITE}/brand/signature/gathering-and-co-signature-logo.png`;
const KIT = "/downloads/the-gathering-and-co-signature-kit.zip";
const NAVY = "#1F3954";
const GREEN = "#17A35E";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Email-safe signature HTML: one table, inline styles, a hosted logo. */
function signatureHtml(p: { name: string; title: string; email: string; phone: string }) {
  const phone = p.phone.trim();
  const tel = phone.replace(/[^+\d]/g, "");
  return `<table cellpadding="0" cellspacing="0" border="0" style="font-family:Montserrat,Arial,Helvetica,sans-serif;color:${NAVY};border-collapse:collapse">
<tr><td style="padding:0 0 10px 0"><img src="${LOGO}" alt="The Gathering &amp; Co." width="176" height="69" style="display:block;width:176px;height:69px;border:0"></td></tr>
<tr><td style="border-top:2px solid #33CC7A;padding:10px 0 0 0;font-size:15px;line-height:20px;font-weight:700;color:${NAVY}">${esc(p.name || "Your name")}</td></tr>
<tr><td style="font-size:12px;line-height:18px;color:#3E4C5E">${esc(p.title || "Your title")} · The Gathering &amp; Co.</td></tr>
<tr><td style="padding-top:6px;font-size:12px;line-height:18px;color:#3E4C5E"><a href="mailto:${esc(p.email)}" style="color:${NAVY};text-decoration:none">${esc(p.email)}</a>${phone ? ` &nbsp;·&nbsp; <a href="tel:${esc(tel)}" style="color:${NAVY};text-decoration:none">${esc(phone)}</a>` : ""} &nbsp;·&nbsp; <a href="${SITE}" style="color:${GREEN};text-decoration:none;font-weight:700">thegatheringandco.online</a></td></tr>
<tr><td style="padding-top:8px;font-size:11px;line-height:16px;font-style:italic;color:#6B7280">Good things happen when people come together.</td></tr>
</table>`;
}

function signatureText(p: { name: string; title: string; email: string; phone: string }) {
  return [p.name, `${p.title} · The Gathering & Co.`, [p.email, p.phone.trim(), "thegatheringandco.online"].filter(Boolean).join(" · "), "Good things happen when people come together."].join("\n");
}

export default function SignatureStudio() {
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [copied, setCopied] = useState<"" | "rich" | "html">("");

  const choose = (k: string) => {
    setKey(k);
    const person = TEAM.find((p) => p.key === k);
    setName(person?.name ?? "");
    setTitle(person?.title ?? "");
    setEmail(person?.email ?? "");
    setCopied("");
  };
  const details = { name, title, email: email || "yourname@thegatheringandco.online", phone };
  const html = signatureHtml(details);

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
        <li><b>Choose your name</b> below and check your title. Add a phone number if you want one in your signature.</li>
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
        <label>Your name in the team
          <select value={key} onChange={(e) => choose(e.target.value)}>
            <option value="">Choose…</option>
            {TEAM.map((p) => <option key={p.key} value={p.key}>{p.name}{p.title ? "" : " (add your title)"}</option>)}
          </select>
        </label>
        <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" /></label>
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Your role or title" /></label>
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
        {!name && <p className="signature-note">Choose your name to fill in your details.</p>}
      </div>
    </section>
  </div>;
}
