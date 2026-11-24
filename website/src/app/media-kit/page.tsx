import Link from "next/link";
import PageFrame from "../page-frame";
import { getSections, section } from "../site-sections";
import { contactEmails, getCollection, getSiteConfig, pageMetadata, str } from "../cms-data";
import { CmsImage, initials, Md } from "../cms-render";
import type { MediaInfo } from "../cms-data";

export function generateMetadata() {
  return pageMetadata("media-kit", {
    title: "Media Kit | The Gathering & Co.",
    description: "Logos, a short company description, leadership details and press contacts for The Gathering & Co., an event strategy and experiences company based in Nairobi, Kenya.",
  });
}


const LOGOS = [
  { file: "logo-horizontal-navy", label: "Horizontal · navy and green", note: "For light backgrounds", dark: false },
  { file: "logo-circle-navy", label: "Circle mark · navy and green", note: "For light backgrounds, avatars and square spaces", dark: false },
  { file: "logo-horizontal-white-green", label: "Horizontal · white and green", note: "For dark or photo backgrounds", dark: true },
  { file: "logo-circle-white-green", label: "Circle mark · white and green", note: "For dark or photo backgrounds", dark: true },
] as const;

function photoUrl(media: Record<string, MediaInfo>, reference: unknown) {
  if (typeof reference !== "string") return "";
  if (reference.startsWith("convex-media:")) return media[reference]?.url ?? "";
  return /^https:\/\//.test(reference) ? reference : "";
}

export default async function MediaKitPage() {
  const [team, site, sections] = await Promise.all([getCollection("team"), getSiteConfig(), getSections()]);
  const about = section(sections, "company-description");
  const { general, partnerships } = contactEmails(site);
  const leaders = team.items.filter((person) => str(person.data.group) === "Leadership");

  return <PageFrame pageKey="media-kit" section="Media Kit" title={<>For press<br /><em>and partners.</em></>} description="Logos, a company description you can quote, our leadership team and who to contact. Everything here may be used to report on or promote our work accurately." hideVisuals>
    <div className="media-kit">
      <section className="media-kit-section" aria-labelledby="mk-about">
        <p className="eyebrow">01 · About the company</p>
        <h2 id="mk-about">Company description</h2>
        <h3>Short (one paragraph)</h3>
        <blockquote className="media-kit-quote"><Md text={about.intro} /></blockquote>
        <h3>Longer</h3>
        <blockquote className="media-kit-quote"><Md text={about.body} /></blockquote>
        <dl className="media-kit-facts">
          <div><dt>Name</dt><dd>The Gathering &amp; Co.</dd></div>
          <div><dt>Based in</dt><dd><Md text={site?.location || "Nairobi, Kenya"} /></dd></div>
          <div><dt>What we do</dt><dd>Event strategy, conferences and convenings, event production, brand experiences, partnerships and event communications</dd></div>
          <div><dt>Website</dt><dd><Link href="/">thegatheringandco.online</Link></dd></div>
          <div><dt>Tagline</dt><dd>Good things happen when people come together.</dd></div>
        </dl>
      </section>

      <section className="media-kit-section" aria-labelledby="mk-logos">
        <p className="eyebrow">02 · Logos</p>
        <h2 id="mk-logos">Logos</h2>
        <p>Each logo is available as SVG (any size, best for print and web) and as a 2000&nbsp;px PNG with a transparent background. Please use them as supplied, without stretching, recolouring or adding effects.</p>
        <p className="media-kit-download"><a className="button button-dark" href="/downloads/the-gathering-and-co-logos.zip" download>Download all logos (ZIP)</a></p>
        <div className="media-kit-logos">
          {LOGOS.map((logo) => <figure className={`media-kit-logo${logo.dark ? " is-dark" : ""}`} key={logo.file}>
            <div className="media-kit-logo-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/brand/${logo.file}.svg`} alt={`The Gathering & Co. logo, ${logo.label.toLowerCase()}`} />
            </div>
            <figcaption><b><Md text={logo.label} /></b><span><Md text={logo.note} /></span><span className="media-kit-links"><a href={`/brand/${logo.file}.svg`} download>SVG</a><a href={`/brand/${logo.file}.png`} download>PNG</a></span></figcaption>
          </figure>)}
        </div>
        <dl className="media-kit-colours">
          <div><dt><span style={{ background: "#1f3954" }} aria-hidden="true" />Navy</dt><dd>#1F3954</dd></div>
          <div><dt><span style={{ background: "#33cc7a" }} aria-hidden="true" />Green</dt><dd>#33CC7A</dd></div>
        </dl>
      </section>

      <section className="media-kit-section" aria-labelledby="mk-founders">
        <p className="eyebrow">03 · Leadership</p>
        <h2 id="mk-founders">Leadership team</h2>
        <div className="media-kit-people">
          {leaders.map((person) => {
            const photo = photoUrl(team.media, person.data.photo);
            return <article className="media-kit-person" key={person.id}>
              {person.data.photo ? <CmsImage className="media-kit-portrait" media={team.media} reference={person.data.photo} alt={`Portrait of ${person.title}`} /> : <div className="media-kit-portrait media-kit-monogram" aria-hidden="true">{initials(person.title)}</div>}
              <div>
                <h3><Md text={person.title} /></h3>
                <p className="leader-title"><Md text={str(person.data.role)} /></p>
                <p><Md text={str(person.data.shortBio)} /></p>
                {photo ? <p><a href={photo} download target="_blank" rel="noopener noreferrer">Download portrait</a></p> : <p className="cms-muted">Portrait available on request.</p>}
              </div>
            </article>;
          })}
        </div>
      </section>

      <section className="media-kit-section" aria-labelledby="mk-contact">
        <p className="eyebrow">04 · Contact</p>
        <h2 id="mk-contact">Press contact</h2>
        <dl className="media-kit-facts">
          <div><dt>Press and interviews</dt><dd><a href={`mailto:${general}?subject=Press%20enquiry`}><Md text={general} /></a></dd></div>
          <div><dt>Partnerships and sponsorship</dt><dd><a href={`mailto:${partnerships}`}><Md text={partnerships} /></a></dd></div>
          {site?.phone && <div><dt>Phone</dt><dd><a href={`tel:${site.phone.replace(/\s+/g, "")}`}><Md text={site.phone} /></a></dd></div>}
        </dl>
        <p>For our latest announcements, see <Link href="/press">press releases</Link>. Company documents, including our capability statement, are on the <Link href="/resources">downloads page</Link>.</p>
      </section>
    </div>
  </PageFrame>;
}
