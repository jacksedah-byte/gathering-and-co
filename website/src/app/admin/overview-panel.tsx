"use client";

import { IconTrigger } from "../animated-icon";
import type React from "react";
import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { COLLECTIONS, isCollectionKey } from "../../../convex/collections";
import { useCms, type SectionId } from "./cms-context";
import { NAV_ICONS } from "./cms-context";
import { Button, Card, EmptyState, PageHeader, Skeleton, StatusPill, dateTime, relativeTime, useNow } from "./cms-ui";

function greeting(now: number) {
  if (!now) return "Welcome back";
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Nairobi" }).format(now));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export function OverviewPanel() {
  const { viewer, navigate, canEdit, role } = useCms();
  const overview = useQuery(api.content.overview, {});
  const enquiries = useQuery(api.cms.listEnquiries, {});
  const applications = useQuery(api.cms.listApplications, {});
  const freshApplications = (applications ?? []).filter((row) => (row.reviewStage ?? "New") === "New");
  const subscribers = useQuery(api.cms.listSubscribers, {});
  const activity = useQuery(api.cms.listActivity, {});
  const analytics = useQuery(api.site.analyticsSummary, { days: 7 });
  const registrations = useQuery(api.events.registrationSummary, {});
  const now = useNow();
  const [showChecks, setShowChecks] = useState(false);
  const checks = useQuery(api.content.siteChecks, showChecks ? {} : "skip");
  const checkSections = checks ? [
    { key: "drafts", label: "Unpublished drafts", data: checks.drafts },
    { key: "seo", label: "Missing search title or description", data: checks.missingSeo },
    { key: "alt", label: "Images without a description", data: checks.missingAlt },
    { key: "dates", label: "Live events without a date", data: checks.missingEventDates },
    { key: "placeholders", label: "Possible placeholder text", data: checks.placeholders },
    { key: "links", label: "Broken links or missing images", data: checks.links },
  ] : [];
  const checkTotal = checkSections.reduce((sum, section) => sum + section.data.count, 0);
  const firstName = (viewer.name || viewer.email || "").split(/[\s@]/)[0];

  const enquiryStats = useMemo(() => {
    const rows = enquiries ?? [];
    const stageOf = (row: (typeof rows)[number]) => row.stage ?? (row.status === "Closed" ? "Won" : row.status === "In progress" ? "Contacted" : "New");
    return {
      fresh: rows.filter((row) => stageOf(row) === "New"),
      due: rows.filter((row) => row.followUpAt && row.followUpAt <= now + 86_400_000 && !["Won", "Lost", "Not a fit"].includes(stageOf(row))),
      open: rows.filter((row) => !["Won", "Lost", "Not a fit"].includes(stageOf(row))).length,
    };
  }, [enquiries, now]);

  const totals = useMemo(() => {
    if (!overview) return null;
    let published = 0, drafts = 0;
    for (const count of Object.values(overview.counts)) { published += count.published; drafts += count.drafts + count.review; }
    return { published, drafts };
  }, [overview]);

  const upcomingEvents = (registrations ?? []).filter((event) => event.startsAt && event.startsAt > now).slice(0, 3);

  const quick: { label: string; icon: string; section: SectionId; item?: string; area?: string }[] = [
    { label: "Write an article", icon: "≡", section: "insights", item: "new", area: "insights" },
    { label: "Add an event", icon: "◷", section: "events", item: "new", area: "events" },
    { label: "Add an experience", icon: "◌", section: "experiences", item: "new", area: "experiences" },
    { label: "Upload photos", icon: "▧", section: "media", area: "media" },
    { label: "Edit the homepage", icon: "◫", section: "homepage", area: "pages" },
    { label: "Write a newsletter", icon: "✈", section: "newsletter", area: "newsletter" },
  ];

  return <div className="cms-page">
    <PageHeader kicker="Overview" title={`${greeting(now)}${firstName ? `, ${firstName}` : ""}.`} description="What needs your attention and how the website is doing." />

    <div className="cms-stat-grid">
      <Stat label="New enquiries" value={enquiries ? enquiryStats.fresh.length : undefined} note={enquiries ? `${enquiryStats.open} open in the pipeline` : ""} tone="green" onClick={() => navigate("enquiries")} />
      <Stat label="Visits this week" value={analytics?.totalViews} note={analytics ? `${analytics.totalEnquiries} enquiries · ${(analytics.conversion * 100).toFixed(1)}% converted` : ""} onClick={() => navigate("analytics")} />
      <Stat label="Live content" value={totals?.published} note={totals ? `${totals.drafts} drafts and reviews` : ""} onClick={() => navigate("insights")} />
      <Stat label="Subscribers" value={subscribers?.filter((row) => row.status === "Subscribed").length} note="Newsletter audience" onClick={() => navigate("subscribers")} />
    </div>

    <div className="cms-grid-2">
      <Card title="Needs attention" description="Items waiting for review, and follow-ups due today.">
        {overview === undefined || enquiries === undefined ? <Skeleton rows={4} /> : overview.review.length === 0 && enquiryStats.due.length === 0 && enquiryStats.fresh.length === 0 && freshApplications.length === 0
          ? <EmptyState icon="✓" title="All caught up">Nothing is waiting on you.</EmptyState>
          : <ul className="cms-task-list">
            {overview.review.map((item) => <li key={`${item.id}-${item.kind}`}>
              <button type="button" onClick={() => isCollectionKey(item.collection) && navigate(item.collection, item.id)}>
                <StatusPill status="Review" label={item.kind === "Changes" ? "Changes" : "Review"} />
                <span><b>{item.title}</b><small>{isCollectionKey(item.collection) ? COLLECTIONS[item.collection].singular : item.collection} · {item.updatedBy} · {relativeTime(item.updatedAt)}</small></span>
                <i className="cms-row-open" aria-hidden="true">Open</i>
              </button>
            </li>)}
            {enquiryStats.due.slice(0, 5).map((row) => <li key={`due-${row._id}`}>
              <button type="button" onClick={() => navigate("enquiries", row._id)}>
                <StatusPill status="Proposal sent" label="Follow up" />
                <span><b>{row.name}{row.organisation ? ` · ${row.organisation}` : ""}</b><small>Due {relativeTime(row.followUpAt)}</small></span>
                <i className="cms-row-open" aria-hidden="true">Open</i>
              </button>
            </li>)}
            {enquiryStats.fresh.slice(0, 5).map((row) => <li key={`new-${row._id}`}>
              <button type="button" onClick={() => navigate("enquiries", row._id)}>
                <StatusPill status="New" />
                <span><b>{row.name}{row.organisation ? ` · ${row.organisation}` : ""}</b><small>{row.kind} enquiry · {relativeTime(row.createdAt)}</small></span>
                <i className="cms-row-open" aria-hidden="true">Open</i>
              </button>
            </li>)}
            {freshApplications.slice(0, 5).map((row) => <li key={`app-${row._id}`}>
              <button type="button" onClick={() => navigate("applications", row._id)}>
                <StatusPill status="New" label="Application" />
                <span><b>{row.name}</b><small>{row.opportunityTitle ?? row.opportunity} · {relativeTime(row.createdAt)}</small></span>
                <i className="cms-row-open" aria-hidden="true">Open</i>
              </button>
            </li>)}
          </ul>}
      </Card>

      <Card title="Quick actions">
        <div className="cms-quick-grid">
          {quick.filter((item) => role !== "Viewer" && canEdit(item.area)).map((item) => <IconTrigger key={item.label} name={NAV_ICONS[item.section] ?? "edit"} size={22}>{(props, icon) => <button type="button" {...props} className="cms-quick" onClick={(event) => { (props.onClick as ((e: React.MouseEvent) => void) | undefined)?.(event); navigate(item.section, item.item ?? null); }}>
            <span aria-hidden="true">{icon}</span>{item.label}
          </button>}</IconTrigger>)}
          {role === "Viewer" && <p className="cms-quiet">You have view-only access.</p>}
        </div>
      </Card>
    </div>

    <div className="cms-grid-2">
      <Card title="Coming up" description="Scheduled publishing and upcoming events.">
        {overview === undefined ? <Skeleton rows={3} /> : overview.upcoming.length === 0 && upcomingEvents.length === 0
          ? <p className="cms-quiet">Nothing scheduled. Use “Schedule for later” when publishing to line things up.</p>
          : <ul className="cms-task-list">
            {upcomingEvents.map((event) => <li key={event.id}><button type="button" onClick={() => navigate("registrations", event.id)}>
              <span className="cms-date-chip">{event.startsAt ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" }).format(event.startsAt) : ""}</span>
              <span><b>{event.title}</b><small>{event.confirmed} registered{event.capacity ? ` of ${event.capacity}` : ""}{event.waitlist ? ` · ${event.waitlist} waiting` : ""}</small></span><i className="cms-row-open" aria-hidden="true">Open</i>
            </button></li>)}
            {overview.upcoming.map((item) => <li key={`${item.id}-${item.kind}`}><button type="button" onClick={() => isCollectionKey(item.collection) && navigate(item.collection, item.id)}>
              <StatusPill status={item.kind === "publish" ? "Scheduled" : "Archived"} label={item.kind === "publish" ? "Publishes" : "Comes down"} />
              <span><b>{item.title}</b><small>{dateTime(item.at)}</small></span><i className="cms-row-open" aria-hidden="true">Open</i>
            </button></li>)}
          </ul>}
      </Card>

      <Card title="Recent activity" actions={<Button size="sm" variant="ghost" onClick={() => navigate("activity")}>See all</Button>}>
        {activity === undefined ? <Skeleton rows={5} /> : activity.length === 0 ? <p className="cms-quiet">No activity yet.</p> : <ul className="cms-activity">
          {activity.slice(0, 7).map((row) => <li key={row._id}>
            <span className="cms-activity-dot" aria-hidden="true" />
            <span><b>{row.action}</b> {row.entity.toLowerCase()} <q>{row.title}</q><small>{row.actor.split("@")[0]} · {relativeTime(row.createdAt)}</small></span>
          </li>)}
        </ul>}
      </Card>
    </div>

    <Card title="Content checks" description="Find drafts, missing search text, images without a description, events without a date, placeholder text and broken links."
      actions={!showChecks ? <Button size="sm" variant="secondary" onClick={() => setShowChecks(true)}>Check the site</Button> : undefined}>
      {!showChecks ? <p className="cms-quiet">Press “Check the site” to scan every page and item.</p>
        : checks === undefined ? <Skeleton rows={4} />
          : checkTotal === 0 ? <EmptyState icon="✓" title="No issues found">Every check passed.</EmptyState>
            : <div className="cms-checks">
              {checkSections.filter((section) => section.data.count > 0).map((section) => <section key={section.key}>
                <h3 className="cms-subhead">{section.label} <span className="cms-tag">{section.data.count}</span></h3>
                <ul className="cms-check-list">
                  {section.data.items.map((item, index) => {
                    const target = isCollectionKey(item.collection) ? item.collection : item.collection === "pages" ? "pages" : item.collection === "media" ? "media" : null;
                    const body = <><span><b>{item.title}</b><small>{item.detail}</small></span></>
                      return <li key={`${item.title}-${index}`}>{target && (item.collection === "media" || item.id)
                        ? <button type="button" className="cms-check-link" onClick={() => navigate(target, item.id)}>{body}<i className="cms-row-open" aria-hidden="true">Open</i></button>
                        : <span className="cms-check-plain">{body}</span>}</li>;
                  })}
                </ul>
                {section.data.count > section.data.items.length && <p className="cms-hint">And {section.data.count - section.data.items.length} more.</p>}
              </section>)}
            </div>}
    </Card>
  </div>;
}

function Stat({ label, value, note, onClick, tone }: { label: string; value: number | undefined; note: string; onClick: () => void; tone?: "green" }) {
  return <button type="button" className={`cms-stat${tone ? ` cms-stat-${tone}` : ""}`} onClick={onClick}>
    <span>{label}</span>
    <b>{value === undefined ? <span className="cms-skeleton-inline" /> : value.toLocaleString()}</b>
    <small>{note}</small>
  </button>;
}
