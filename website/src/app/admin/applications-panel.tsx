"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { useCms } from "./cms-context";
import { APPLICATION_STAGES, EnquiryDetail, Stars, type ApplicationStage, type Enquiry } from "./enquiries-panel";
import { Button, Card, Drawer, EmptyState, PageHeader, SearchInput, SelectField, Skeleton, StatusPill, dateTime, downloadFile, errorMessage, relativeTime, toCsv, useUi } from "./cms-ui";

const CLOSED: ApplicationStage[] = ["Not progressing", "Withdrawn"];
const stageOf = (row: Enquiry): ApplicationStage => row.reviewStage ?? "New";
const roleOf = (row: Enquiry) => row.opportunityTitle ?? row.opportunity?.replace(/-/g, " ") ?? "General";

/** Applications to opportunities: review them by opportunity, move them through the stages, rate them and reply. */
export function ApplicationsPanel() {
  const { itemId, openItem, canEdit, navigate } = useCms();
  const { toast } = useUi();
  const applications = useQuery(api.cms.listApplications, {}) as Enquiry[] | undefined;
  const update = useMutation(api.crm.updateEnquiry);
  const [view, setView] = useState<"board" | "list">("board");
  const [opportunity, setOpportunity] = useState("all");
  const [query, setQuery] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const editable = canEdit("applications");

  useEffect(() => {
    try { const saved = window.localStorage.getItem("cms-applications-view"); if (saved === "list" || saved === "board") requestAnimationFrame(() => setView(saved)); } catch { /* storage unavailable */ }
  }, []);
  const chooseView = (next: "board" | "list") => { setView(next); try { window.localStorage.setItem("cms-applications-view", next); } catch { /* ignore */ } };

  /** One row per opportunity that has applications, busiest first. */
  const byOpportunity = useMemo(() => {
    const groups = new Map<string, { key: string; title: string; total: number; fresh: number; shortlisted: number; latest: number }>();
    for (const row of applications ?? []) {
      const key = row.opportunity ?? "general";
      const group = groups.get(key) ?? { key, title: roleOf(row), total: 0, fresh: 0, shortlisted: 0, latest: 0 };
      group.total += 1;
      if (stageOf(row) === "New") group.fresh += 1;
      if (["Shortlisted", "Interview", "Offer made"].includes(stageOf(row))) group.shortlisted += 1;
      group.latest = Math.max(group.latest, row.createdAt);
      groups.set(key, group);
    }
    return [...groups.values()].sort((a, b) => b.latest - a.latest);
  }, [applications]);

  const filtered = useMemo(() => (applications ?? []).filter((row) => {
    if (opportunity !== "all" && (row.opportunity ?? "general") !== opportunity) return false;
    if (!query.trim()) return true;
    const text = [row.name, row.email, row.location, row.summary, row.message, roleOf(row), ...(row.tags ?? []), ...(row.answers ?? []).map((answer) => answer.value)].join(" ").toLowerCase();
    return text.includes(query.trim().toLowerCase());
  }), [applications, opportunity, query]);

  const selected = itemId ? applications?.find((row) => row._id === itemId) ?? null : null;

  const moveTo = async (id: string, stage: ApplicationStage) => {
    try { await update({ id: id as Id<"enquiries">, reviewStage: stage }); toast(`Moved to ${stage}`); } catch (error) { toast(errorMessage(error), "error"); }
  };

  const exportCsv = () => {
    const questions = [...new Set(filtered.flatMap((row) => (row.answers ?? []).map((answer) => answer.label)))];
    const rows = [["Received", "Opportunity", "Stage", "Rating", "Name", "Email", "Phone", "Based in", "Could start", "Portfolio", "Experience", "Why they are a good fit", ...questions, "Files", "Reviewer", "Tags"]];
    for (const row of filtered) {
      rows.push([
        dateTime(row.createdAt), roleOf(row), stageOf(row), row.rating ? String(row.rating) : "", row.name, row.email, row.phone ?? "", row.location ?? "", row.timeframe ?? "", row.portfolio ?? "", row.summary ?? "", row.message,
        ...questions.map((label) => row.answers?.find((answer) => answer.label === label)?.value ?? ""),
        (row.attachments ?? []).map((file) => file.fileName).join("; "), row.ownerEmail ?? "", (row.tags ?? []).join("; "),
      ]);
    }
    downloadFile(`applications-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows));
  };

  const columns = APPLICATION_STAGES.filter((stage) => showClosed || !CLOSED.includes(stage));
  const options = [{ value: "all", label: `All opportunities (${applications?.length ?? 0})` }, ...byOpportunity.map((group) => ({ value: group.key, label: `${group.title} (${group.total})` }))];

  return <div className="cms-page cms-page-wide">
    <PageHeader kicker="Company" title="Applications" description="Everyone who has applied for an opportunity on Work With Us. Open an application to read it, download the CV, rate it, add notes and reply."
      actions={<>
        <Button variant="ghost" onClick={() => navigate("forms")}>Edit the form</Button>
        <Button variant="ghost" onClick={exportCsv} disabled={!filtered.length}>Export CSV</Button>
        <div className="cms-segmented" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "board"} onClick={() => chooseView("board")}>Board</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => chooseView("list")}>List</button>
        </div>
      </>} />

    {byOpportunity.length > 0 && <div className="cms-opportunity-strip" aria-label="Applications by opportunity">
      {byOpportunity.map((group) => <button key={group.key} type="button" className={opportunity === group.key ? "cms-opportunity-tile cms-opportunity-tile-active" : "cms-opportunity-tile"} aria-pressed={opportunity === group.key}
        onClick={() => setOpportunity(opportunity === group.key ? "all" : group.key)}>
        <b>{group.title}</b>
        <span><strong>{group.total}</strong> {group.total === 1 ? "application" : "applications"}</span>
        <small>{group.fresh ? `${group.fresh} new` : "None new"}{group.shortlisted ? ` · ${group.shortlisted} shortlisted` : ""}</small>
      </button>)}
    </div>}

    <div className="cms-toolbar">
      <SelectField label="Opportunity" value={opportunity} options={options} onChange={(event) => setOpportunity(event.target.value)} />
      <SearchInput value={query} onChange={setQuery} placeholder="Search name, email, town, answers or tag" label="Search applications" />
    </div>

    {applications === undefined ? <Card><Skeleton rows={6} /></Card>
      : applications.length === 0 ? <Card><EmptyState icon="✍" title="No applications yet" action={<Button variant="secondary" onClick={() => navigate("opportunities")}>Manage opportunities</Button>}>
        When someone presses Apply on an opportunity and sends the form, their application arrives here with their CV and answers.
      </EmptyState></Card>
      : view === "board" ? <>
        <div className="cms-board" aria-label="Application review stages">
          {columns.map((stage) => {
            const cards = filtered.filter((row) => stageOf(row) === stage);
            return <section key={stage} className={`cms-board-col${dragging ? " cms-board-droppable" : ""}`} aria-label={stage}
              onDragOver={(event) => { if (dragging && editable) event.preventDefault(); }}
              onDrop={() => { if (dragging) void moveTo(dragging, stage); setDragging(null); }}>
              <header><StatusPill status={stage} /><span>{cards.length}</span></header>
              <div className="cms-board-cards">
                {cards.map((row) => <article key={row._id} className="cms-board-card" draggable={editable} onDragStart={() => setDragging(row._id)} onDragEnd={() => setDragging(null)}>
                  <button type="button" onClick={() => openItem(row._id)}>
                    <b>{row.name}</b>
                    <small>{roleOf(row)}</small>
                    <span className="cms-board-tags">
                      {row.rating ? <Stars value={row.rating} /> : null}
                      {row.interviewAt ? <span className="cms-chip cms-chip-green">Interview {relativeTime(row.interviewAt)}</span> : null}
                      {row.location ? <span className="cms-chip">{row.location}</span> : null}
                      {row.attachments?.length ? <span className="cms-chip cms-chip-green">{row.attachments.length === 1 ? "CV" : `${row.attachments.length} files`}</span> : null}
                      {(row.tags ?? []).slice(0, 2).map((tag) => <span key={tag} className="cms-chip">{tag}</span>)}
                    </span>
                    <small className="cms-board-when">{relativeTime(row.createdAt)}{row.ownerEmail ? ` · ${row.ownerEmail.split("@")[0]}` : ""}</small>
                  </button>
                </article>)}
                {!cards.length && <p className="cms-board-empty">{dragging ? "Drop here" : "Nothing here"}</p>}
              </div>
            </section>;
          })}
        </div>
        <label className="cms-inline-check"><input type="checkbox" checked={showClosed} onChange={(event) => setShowClosed(event.target.checked)} />Show Not progressing and Withdrawn</label>
      </>
      : <Card padded={false}>
        <div className="cms-table-wrap"><table className="cms-table">
          <thead><tr><th>Received</th><th>Name</th><th>Opportunity</th><th>Stage</th><th>Rating</th><th>Based in</th><th>Files</th></tr></thead>
          <tbody>
            {filtered.map((row) => <tr key={row._id} onClick={() => openItem(row._id)} className="cms-clickable">
              <td>{relativeTime(row.createdAt)}</td>
              <td><button type="button" className="cms-link-button" onClick={(event) => { event.stopPropagation(); openItem(row._id); }}><b>{row.name}</b></button><small className="cms-cell-sub">{row.email}</small></td>
              <td>{roleOf(row)}</td>
              <td><StatusPill status={stageOf(row)} /></td>
              <td>{row.rating ? <Stars value={row.rating} /> : "—"}</td>
              <td>{row.location ?? "—"}</td>
              <td>{(row.attachments ?? []).length ? (row.attachments ?? []).map((file) => file.url
                ? <a key={file.storageId} href={file.url} target="_blank" rel="noopener noreferrer" download={file.fileName} onClick={(event) => event.stopPropagation()}>{file.label} <span aria-hidden="true">↓</span></a>
                : <span key={file.storageId}>{file.label}</span>).reduce<ReactNode[]>((all, link, index) => index ? [...all, " · ", link] : [link], []) : "—"}</td>
            </tr>)}
          </tbody>
        </table></div>
        {!filtered.length && <EmptyState icon="⌕" title="Nothing matches">Try another word or opportunity.</EmptyState>}
      </Card>}

    <Drawer open={Boolean(selected)} title={selected ? selected.name : ""} onClose={() => openItem(null)} wide>
      {selected && <EnquiryDetail key={selected._id} enquiry={selected} />}
    </Drawer>
  </div>;
}
