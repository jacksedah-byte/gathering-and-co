import Link from "next/link";
import type { Metadata } from "next";
import "./preview.css";

export const metadata: Metadata = {
  title: "Preview | The Gathering & Co.",
  robots: { index: false, follow: false },
};

const LINKS = [
  {
    href: "/",
    label: "Website",
    title: "The public website",
    copy: "Every page, using the content built into the site. Forms are shown but nothing is sent from this preview.",
    points: ["Home, What we do, Experiences, Events, Platforms", "Our story, Team, Insights, Gallery, Resources, Press, FAQs", "Start a project, Partnerships, Work with us, Contact"],
  },
  {
    href: "/cms-demo",
    label: "CMS",
    title: "The content management system",
    copy: "The full CMS with sample enquiries, events, guests and articles. Click anything: edits, approvals and check-ins work while you're on the page, and nothing is saved.",
    points: ["Switch between Owner, Editor and Viewer at the top", "Try Enquiries, Events → Registrations, Newsletter and Forms", "Works on a phone: open the menu with ☰"],
  },
  {
    href: "/brand-kit",
    label: "Brand",
    title: "Company assets",
    copy: "Logos in navy and green and the original black and gold, icons, the link-preview image and the colour palette, all downloadable.",
    points: ["SVG and PNG for every logo", "One-click download of everything as a .zip"],
  },
];

export default function PreviewHub() {
  return <main className="pv-page">
    <header className="pv-head">
      <p className="pv-kicker">The Gathering &amp; Co. · Preview build</p>
      <h1>Preview links</h1>
      <p className="pv-lead">A private preview of the website, the CMS and the brand assets, built from the latest work. It isn&apos;t connected to the live database, so you can click around freely.</p>
    </header>
    <div className="pv-cards">
      {LINKS.map((link) => <Link className="pv-card" href={link.href} key={link.href}>
        <span className="pv-card-label">{link.label}</span>
        <b>{link.title}</b>
        <p>{link.copy}</p>
        <ul>{link.points.map((point) => <li key={point}>{point}</li>)}</ul>
        <span className="pv-card-go">Open {link.label.toLowerCase()} →</span>
      </Link>)}
    </div>
    <section className="pv-section">
      <h2>What&apos;s different in the real CMS</h2>
      <p className="pv-note">The real CMS lives at /admin and asks you to sign in with WorkOS. It saves to Convex, sends email through Resend once the keys are set, and accepts photo, video and PDF uploads. This preview shows the same screens with made-up sample data.</p>
    </section>
  </main>;
}
