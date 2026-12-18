"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useCms } from "./cms-context";
import { Button, Card, LinkButton, Notice, PageHeader, Skeleton, dateTime, errorMessage, relativeTime, useUi } from "./cms-ui";

export default function SitemapPanel() {
  const { canEdit } = useCms();
  const { toast } = useUi();
  const overview = useQuery(api.seo.sitemapOverview, {});
  const requestCheck = useMutation(api.seo.requestSitemapCheck);
  const [busy, setBusy] = useState(false);
  const editable = canEdit("pages");

  const check = async () => {
    setBusy(true);
    try {
      await requestCheck({});
      toast("Checking the live sitemap. The result shows here in a few seconds.");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  };

  const status = overview?.status ?? null;
  const collectionGroups = overview?.groups.filter((group) => group.label !== "Main pages") ?? [];
  const mainGroup = overview?.groups.find((group) => group.label === "Main pages");

  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Sitemap" description="The list of pages search engines are invited to read. It is built from published content every time it is requested."
      actions={<>
        <LinkButton href={overview?.sitemapUrl ?? "/sitemap.xml"} external size="sm">Open sitemap.xml</LinkButton>
        {editable && <Button variant="primary" busy={busy} onClick={() => void check()}>Check the live sitemap</Button>}
      </>} />

    {overview === undefined ? <Card><Skeleton rows={5} /></Card> : <>
      {!overview.configured && <Notice tone="warning" title="The live address is not set.">Add <code>SITE_URL</code> on Convex so the CMS can find the live sitemap and its links are complete.</Notice>}

      <Card title="Latest check">
        {status ? <div className="cms-stack">
          <div className="cms-stat-grid">
            <div className={`cms-stat${status.ok ? " cms-stat-green" : ""}`}><span>Live sitemap</span><b style={{ fontSize: 24 }}>{status.ok ? "Loading" : "Problem"}</b><small>{status.status ? `HTTP ${status.status}` : status.error || "No answer"}</small></div>
            <div className="cms-stat"><span>Addresses found</span><b>{status.urlCount ?? "–"}</b><small>In the live sitemap.xml</small></div>
            <div className="cms-stat"><span>Response time</span><b>{status.ms} <small>ms</small></b><small>How long the file took</small></div>
            <div className="cms-stat"><span>Checked</span><b style={{ fontSize: 24 }}>{relativeTime(status.checkedAt)}</b><small>{dateTime(status.checkedAt)}</small></div>
          </div>
          {!status.ok && status.error && <Notice tone="danger" title="The sitemap did not load properly.">{status.error} <a href={overview.sitemapUrl} target="_blank" rel="noopener noreferrer">Open it in a new tab</a> and check it loads.</Notice>}
          {status.ok && status.urlCount !== overview.total && <Notice tone="info">The live file has {status.urlCount} addresses while the CMS counts {overview.total} from current content. The live site may be showing an older build; check again in a minute after publishing.</Notice>}
        </div> : <p className="cms-quiet">Not checked yet. Choose “Check the live sitemap” to load it from the website and count the addresses.</p>}
      </Card>

      <div className="cms-stat-grid cms-stat-grid-compact">
        <div className="cms-stat cms-stat-green"><span>In the sitemap</span><b>{overview.total}</b><small>Addresses right now</small></div>
        <div className="cms-stat"><span>Main pages</span><b>{mainGroup?.paths.length ?? 0}</b><small>Fixed website pages</small></div>
        <div className="cms-stat"><span>Content pages</span><b>{collectionGroups.reduce((sum, group) => sum + group.paths.length, 0)}</b><small>Published entries</small></div>
        <div className="cms-stat"><span>Pages made in the CMS</span><b>{overview.customPages.length}</b><small>Live pages at /pages/…</small></div>
      </div>

      <Card title="What is in the sitemap" description="Counts come from current published content, the same data that builds /sitemap.xml.">
        <div className="cms-stack">
          {overview.groups.map((group) => <details key={group.label} className="cms-details">
            <summary><b>{group.label}</b> · {group.paths.length} {group.paths.length === 1 ? "address" : "addresses"}</summary>
            <div className="cms-table-wrap"><table className="cms-table cms-table-compact">
              <thead><tr><th>Address</th></tr></thead>
              <tbody>{group.paths.map((path) => <tr key={path}><td><a href={path} target="_blank" rel="noopener noreferrer"><code>{path}</code></a></td></tr>)}</tbody>
            </table></div>
          </details>)}
          {overview.customPages.length > 0 && <details className="cms-details" open>
            <summary><b>Pages made in the CMS</b> · {overview.customPages.length}</summary>
            <div className="cms-table-wrap"><table className="cms-table cms-table-compact">
              <thead><tr><th>Address</th><th>Title</th><th>Last changed</th></tr></thead>
              <tbody>{overview.customPages.map((page) => <tr key={page.path}><td><a href={page.path} target="_blank" rel="noopener noreferrer"><code>{page.path}</code></a></td><td>{page.title}</td><td>{relativeTime(page.updatedAt)}</td></tr>)}</tbody>
            </table></div>
          </details>}
        </div>
      </Card>

      <div className="cms-grid-2">
        <Card title="Kept out of search engines" description="Pages with no-index switched on, which also leave the sitemap.">
          {overview.hidden.length === 0 ? <p className="cms-quiet">No published page is hidden from search.</p> : <ul className="cms-list">
            {overview.hidden.map((page) => <li key={page.path}><code>{page.path}</code> · {page.title}<small className="cms-cell-sub">{page.reason}</small></li>)}
          </ul>}
        </Card>
        <Card title="Rules to know" description="Why some addresses never appear in the sitemap.">
          <dl className="cms-dl">{overview.findings.map((finding) => <div key={finding.label}><dt>{finding.label}</dt><dd>{finding.value}</dd></div>)}</dl>
          <p className="cms-hint">Robots file: <a href={overview.robotsUrl} target="_blank" rel="noopener noreferrer">{overview.robotsUrl}</a></p>
        </Card>
      </div>
    </>}
  </div>;
}
