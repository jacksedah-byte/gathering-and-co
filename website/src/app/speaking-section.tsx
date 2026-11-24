import Link from "next/link";
import { AnimatedIcon, IconBadge } from "./animated-icons";
import { mediaUrl, refList, str, type ContentBundle } from "./cms-data";
import { CmsImage, formatDate, initials, Md } from "./cms-render";
import { paragraphs, SectionHeading, type Section } from "./site-sections";


/**
 * "On stage": the leadership team as moderators, speakers and panellists, with
 * appearances from the CMS (Speaking & moderation).
 */
export default function SpeakingSection({ appearances, team, copy, booking }: { appearances: ContentBundle; team: ContentBundle; copy: Section; booking: Section }) {
  if (copy.hidden) return null;
  const leaders = team.items.filter((member) => str(member.data.group) === "Leadership");
  const countFor = (id: string) => appearances.items.filter((item) => item.data.person === id).length;

  return <section className="speaking-section" id="speaking" aria-labelledby="speaking-title">
    <div className="speaking-head">
      <div>
        <p className="eyebrow"><AnimatedIcon name="mic" /> <Md text={copy.eyebrow} /></p>
        <h2 id="speaking-title"><SectionHeading s={copy} /></h2>
      </div>
      <div className="speaking-lead">
        {paragraphs(copy.body).map((text) => <p key={text}><Md text={text} /></p>)}
      </div>
    </div>

    <div className="speaker-cards">
      {leaders.map((member) => {
        const photo = mediaUrl(team.media, member.data.photo);
        const count = countFor(member.id);
        return <article className="speaker-card" key={member.id}>
          <div className="speaker-portrait">{photo ? <CmsImage media={team.media} reference={member.data.photo} alt={member.title} /> : <span>{initials(member.title)}</span>}</div>
          <div>
            <h3><Md text={member.title} /></h3>
            <p className="speaker-role"><Md text={str(member.data.role)} /></p>
            <p className="speaker-tags">Available to moderate, speak or join a panel</p>
            {count > 0 && <p className="speaker-count">{count} {count === 1 ? "appearance" : "appearances"} below</p>}
          </div>
        </article>;
      })}
    </div>

    {appearances.items.length > 0 ? <div className="appearance-list">
      {appearances.items.map((item) => {
        const person = refList(appearances, item.data.person)[0];
        const link = str(item.data.link);
        const meta = [str(item.data.organiser), str(item.data.place), formatDate(item.data.date)].filter(Boolean).join(" · ");
        const body = <>
          <div className="appearance-top"><IconBadge name={str(item.data.role) === "MC / Host" ? "megaphone" : "mic"} /><span className="appearance-role"><Md text={str(item.data.role)} /></span></div>
          {item.data.photo ? <CmsImage className="appearance-photo" media={appearances.media} reference={item.data.photo} alt={`${person?.title ?? "Our team"} at ${item.title}`} /> : null}
          <h3><Md text={item.title} /></h3>
          {str(item.data.topic) && <p className="appearance-topic">“{str(item.data.topic)}”</p>}
          {str(item.data.summary) && <p><Md text={str(item.data.summary)} /></p>}
          <p className="appearance-meta">{person && <b><Md text={person.title} /></b>}{meta && <span><Md text={meta} /></span>}</p>
          {link && <span className="info-more">View</span>}
        </>;
        return link
          ? <a className="appearance-card" href={link} target="_blank" rel="noopener noreferrer" key={item.id}><Md text={body} /></a>
          : <article className="appearance-card" key={item.id}><Md text={body} /></article>;
      })}
    </div> : (copy.intro ? <p className="appearance-empty"><Md text={copy.intro} /></p> : null)}

    {!booking.hidden && <div className="speaking-offer">
      <div>
        <p className="eyebrow"><Md text={booking.eyebrow} /></p>
        <h3><SectionHeading s={booking} /></h3>
        {booking.intro && <p><Md text={booking.intro} /></p>}
        {booking.items.length > 0 && <ul>{booking.items.map((item) => <li key={item.title}><AnimatedIcon name={item.icon ?? "spark"} /><Md text={item.title} /></li>)}</ul>}
      </div>
      <div className="speaking-actions">
        {booking.buttonLabel && booking.buttonUrl && <Link className="button button-light" href={booking.buttonUrl}><Md text={booking.buttonLabel} /></Link>}
        <Link className="text-link icon-trigger" href="/what-we-do/moderation-and-speaking"><AnimatedIcon name="mic" /> About this service</Link>
      </div>
    </div>}
  </section>;
}
