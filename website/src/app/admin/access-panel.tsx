"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { AREA_LABELS } from "./cms-context";
import { Button, Card, Drawer, EmptyState, Notice, PageHeader, Skeleton, StatusPill, TextField, Toggle, errorMessage, relativeTime, useUi } from "./cms-ui";

type Role = "Owner" | "Editor" | "Viewer";
type Member = {
  _id: Id<"cmsMembers">;
  email: string;
  name: string;
  role: Role;
  status: "Active" | "Disabled";
  addedBy: string;
  createdAt: number;
  lastSeenAt?: number;
  inviteExpiresAt?: number;
  sections?: string[];
};

const ROLES: { role: Role; title: string; copy: string }[] = [
  { role: "Owner", title: "Owner", copy: "Everything, including publishing approvals, team access and personal-data requests." },
  { role: "Editor", title: "Editor", copy: "Creates and edits content. Can be limited to some areas below." },
  { role: "Viewer", title: "Viewer", copy: "Can look around and read enquiries, but can't change anything." },
];

export default function AccessPanel({ viewerEmail, viewerRole }: { viewerEmail: string | null; viewerRole: Role }) {
  const data = useQuery(api.cms.listMembers, {}) as { members: Member[]; rootEmails: string[] } | undefined;
  const remove = useMutation(api.cms.deleteMember);
  const { toast, confirm } = useUi();
  const [editing, setEditing] = useState<Member | "new" | null>(null);
  const isOwner = viewerRole === "Owner";

  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Team & access" description="Who can sign in to the CMS and what they can change. People sign in with the email address you add here."
      actions={isOwner && <Button variant="primary" icon="+" onClick={() => setEditing("new")}>Add a person</Button>} />
    {!isOwner && <Notice tone="info">Only Owners can add people or change access.</Notice>}

    <Card title="People" padded={false}>
      {data === undefined ? <div className="cms-pad"><Skeleton rows={4} /></div> : <ul className="cms-entry-list">
        {data.rootEmails.map((email) => <li key={email} className="cms-entry-row">
          <span className="cms-avatar" aria-hidden="true">{email.slice(0, 2).toUpperCase()}</span>
          <div className="cms-entry-main cms-entry-static"><b>{email}{email === viewerEmail ? " (you)" : ""}</b><small>Workspace owner · set in the hosting environment, so it can&apos;t be removed here</small></div>
          <div className="cms-entry-meta"><StatusPill status="Active" label="Owner" /></div>
        </li>)}
        {data.members.map((member) => <li key={member._id} className="cms-entry-row">
          <span className="cms-avatar" aria-hidden="true">{(member.name || member.email).slice(0, 2).toUpperCase()}</span>
          <button type="button" className="cms-entry-main" disabled={!isOwner} onClick={() => setEditing(member)}>
            <b>{member.name}{member.email === viewerEmail ? " (you)" : ""}</b>
            <small>{member.email} · {member.lastSeenAt ? `last signed in ${relativeTime(member.lastSeenAt)}` : "hasn't signed in yet"}{member.role === "Editor" && member.sections?.length ? ` · ${member.sections.length} areas` : ""}</small>
          </button>
          <div className="cms-entry-meta">
            {member.status === "Disabled" && <StatusPill status="Disabled" />}
            <StatusPill status={member.role === "Owner" ? "Published" : member.role === "Editor" ? "Scheduled" : "Draft"} label={member.role} />
          </div>
          {isOwner && member.email !== viewerEmail && <Button size="sm" variant="ghost" className="cms-danger-text" onClick={async () => {
            if (!(await confirm({ title: `Remove ${member.name}?`, body: "They will no longer be able to sign in to the CMS. Their past changes stay in Activity.", confirmLabel: "Remove access", tone: "danger" }))) return;
            try { await remove({ id: member._id }); toast("Access removed"); } catch (error) { toast(errorMessage(error), "error"); }
          }}>Remove</Button>}
        </li>)}
        {data.members.length === 0 && data.rootEmails.length === 0 && <EmptyState icon="⚿" title="No one added yet" />}
      </ul>}
    </Card>

    <Card title="What each role can do">
      <dl className="cms-dl">{ROLES.map((item) => <div key={item.role}><dt>{item.title}</dt><dd>{item.copy}</dd></div>)}</dl>
    </Card>

    <Card title="Two-step sign-in">
      <p className="cms-quiet">Sign-in is handled by WorkOS. Two-step sign-in (a second code or an authenticator app) is switched on in the WorkOS dashboard under Authentication › Multi-factor authentication. Turn it on there and require it for Owners; the CMS uses the result automatically. No extra setting is needed here.</p>
    </Card>

    <Drawer open={editing !== null} title={editing === "new" ? "Add a person" : editing ? `Edit ${editing.name}` : ""} onClose={() => setEditing(null)}>
      {editing !== null && <MemberForm key={editing === "new" ? "new" : editing._id} member={editing === "new" ? null : editing} isSelf={editing !== "new" && editing.email === viewerEmail} onDone={() => setEditing(null)} />}
    </Drawer>
  </div>;
}

function MemberForm({ member, isSelf, onDone }: { member: Member | null; isSelf: boolean; onDone: () => void }) {
  const save = useMutation(api.cms.saveMember);
  const { toast } = useUi();
  const [email, setEmail] = useState(member?.email ?? "");
  const [name, setName] = useState(member?.name ?? "");
  const [role, setRole] = useState<Role>(member?.role ?? "Editor");
  const [active, setActive] = useState(member ? member.status === "Active" : true);
  const [limited, setLimited] = useState(Boolean(member?.sections?.length));
  const [sections, setSections] = useState<string[]>(member?.sections ?? []);
  const [expires, setExpires] = useState(member?.inviteExpiresAt ? new Date(member.inviteExpiresAt).toISOString().slice(0, 10) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return <form className="cms-stack" onSubmit={async (event) => {
    event.preventDefault();
    if (role === "Editor" && limited && !sections.length) { setError("Choose at least one area, or let them edit everything."); return; }
    setBusy(true); setError("");
    try {
      await save({ email, name, role, status: active ? "Active" : "Disabled", sections: role === "Editor" && limited ? sections : [], inviteExpiresAt: expires ? new Date(`${expires}T23:59:59`).getTime() : undefined });
      toast(member ? "Access updated" : `${name || email} can now sign in`);
      onDone();
    } catch (problem) { setError(errorMessage(problem)); } finally { setBusy(false); }
  }}>
    {error && <Notice tone="danger">{error}</Notice>}
    <TextField label="Email address" type="email" required value={email} disabled={Boolean(member)} onChange={(event) => setEmail(event.target.value)} help={member ? undefined : "They sign in with this address. Nothing is sent to them, so let them know."} autoFocus={!member} />
    <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} />
    <fieldset className="cms-fieldset">
      <legend>Role</legend>
      <div className="cms-radio-cards">
        {ROLES.map((item) => <label key={item.role} className={role === item.role ? "cms-radio-card cms-radio-on" : "cms-radio-card"}>
          <input type="radio" name="role" value={item.role} checked={role === item.role} disabled={isSelf} onChange={() => setRole(item.role)} />
          <span><b>{item.title}</b><small>{item.copy}</small></span>
        </label>)}
      </div>
      {isSelf && <p className="cms-hint">You can&apos;t change your own role.</p>}
    </fieldset>
    {role === "Editor" && <fieldset className="cms-fieldset">
      <legend>Areas they can change</legend>
      <Toggle label="Only some areas" help="Off means they can edit everything an Editor can." checked={limited} onChange={setLimited} />
      {limited && <div className="cms-check-grid">
        {AREA_LABELS.map((item) => <label key={item.area} className="cms-inline-check">
          <input type="checkbox" checked={sections.includes(item.area)} onChange={(event) => setSections((current) => event.target.checked ? [...current, item.area] : current.filter((area) => area !== item.area))} />
          {item.label}
        </label>)}
      </div>}
    </fieldset>}
    {member && !isSelf && <Toggle label="Can sign in" help="Turn off to pause access without removing the person." checked={active} onChange={setActive} />}
    <TextField label="Invite expires (optional)" type="date" value={expires} onChange={(event) => setExpires(event.target.value)} help="Leave blank for no expiry." />
    <div className="cms-inline-actions"><Button type="submit" variant="primary" busy={busy}>{member ? "Save changes" : "Add person"}</Button><Button variant="ghost" onClick={onDone}>Cancel</Button></div>
  </form>;
}
