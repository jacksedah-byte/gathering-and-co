import Link from "next/link";
import { AnimatedIcon, IconBadge } from "./animated-icons";
import { mediaUrl, refList, str, type ContentBundle } from "./cms-data";
import { CmsImage, formatDate, initials } from "./cms-render";

const OFFER = ["Panel moderation", "MC and hosting", "Keynotes and talks", "Panel participation", "Facilitation"];

/**
 * "On stage": the leadership team as moderators, speakers and panellists, with
 * appearances from the CMS (Speaking & moderation).
 */
export default function SpeakingSection({ appearances, team }: { appearances: ContentBundle; team: ContentBundle }) {
  const leaders = team.items.filter((member) => str(member.data.group) === "Leadership");
  const countFor = (id: string) => appearances.items.filter((item) => item.data.person === id).length;

  return <section className="speaking-section" id="speaking" aria-labelledby="speaking-title">
    <div className="speaking-head">
      <div>
        <p className="eyebrow"><AnimatedIcon name="mic" /> On stage</p>
        <h2 id="speaking-title">Our team on stage,<br /><em>not just behind it.</em></h2>
      </div>
      <div className="speaking-lead">
        <p>We design programmes for a living, and we also step up to the microphone. Our leadership team moderates panels, hosts programmes and speaks at conferences, campus events and forums organised by others.</p>
        <p>That experience shapes the events we run for you: we know what a speaker needs before they walk on stage, and what keeps an audience listening once they do.</p>
      </div>
    </div>

    <div className="speaker-cards">
      {leaders.map((member) => {
        const photo = mediaUrl(team.media, member.data.photo);
        const count = countFor(member.id);
        return <article className="speaker-card" key={member.id}>
          <div className="speaker-portrait">{photo ? <CmsImage media={team.media} reference={member.data.photo} alt={member.title} /> : <span>{initials(member.title)}</span>}</div>
          <div>
            <h3>{member.title}</h3>
            <p className="speaker-role">{str(member.data.role)}</p>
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
          <div className="appearance-top"><IconBadge name={str(item.data.role) === "MC / Host" ? "megaphone" : "mic"} /><span className="appearance-role">{str(item.data.role)}</span></div>
          {item.data.photo ? <CmsImage className="appearance-photo" media={appearances.media} reference={item.data.photo} alt={`${person?.title ?? "Our team"} at ${str(item.data.event)}`} /> : null}
          <h3>{str(item.data.event) || item.title}</h3>
          {str(item.data.topic) && <p className="appearance-topic">“{str(item.data.topic)}”</p>}
          {str(item.data.summary) && <p>{str(item.data.summary)}</p>}
          <p className="appearance-meta">{person && <b>{person.title}</b>}{meta && <span>{meta}</span>}</p>
          {link && <span className="info-more">View <span aria-hidden="true">↗</span></span>}
        </>;
        return link
          ? <a className="appearance-card" href={link} target="_blank" rel="noopener noreferrer" key={item.id}>{body}</a>
          : <article className="appearance-card" key={item.id}>{body}</article>;
      })}
    </div> : <p className="appearance-empty">Recent talks, panels and moderated sessions are being added here.</p>}

    <div className="speaking-offer">
      <div>
        <p className="eyebrow">Book us for your stage</p>
        <h3>Need a moderator, MC or speaker?</h3>
        <p>We prepare like it is our own event: we read the brief, speak with your panellists beforehand and keep the session sharp and on time.</p>
        <ul>{OFFER.map((item) => <li key={item}><AnimatedIcon name="spark" />{item}</li>)}</ul>
      </div>
      <div className="speaking-actions">
        <Link className="button button-light" href="/start-a-project">Book a speaker or moderator <span aria-hidden="true">↗</span></Link>
        <Link className="text-link icon-trigger" href="/what-we-do/moderation-and-speaking"><AnimatedIcon name="mic" /> About this service <span aria-hidden="true">↗</span></Link>
      </div>
    </div>
  </section>;
}
