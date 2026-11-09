"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

type Member = {
  _id: Id<"cmsMembers">;
  email: string;
  name: string;
  role: "Owner" | "Editor" | "Viewer";
  status: "Active" | "Disabled";
  addedBy: string;
  createdAt: number;
  lastSeenAt?: number;
};

type AccessResult = { members: Member[]; rootEmails: string[] };

const roleCopy: Record<Member["role"], string> = {
  Owner: "Full access, including team and access management.",
  Editor: "Create and publish content, partners, media and settings.",
  Viewer: "Read-only access to the CMS workspace and enquiries.",
};

export default function AccessPanel({
  viewerEmail,
  viewerRole,
}: {
  viewerEmail: string | null;
  viewerRole: "Owner" | "Editor" | "Viewer";
}) {
  const data = useQuery(api.cms.listMembers) as AccessResult | undefined;
  const saveMember = useMutation(api.cms.saveMember);
  const deleteMember = useMutation(api.cms.deleteMember);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Member["role"]>("Editor");
  const [status, setStatus] = useState<Member["status"]>("Active");
  const [editingId, setEditingId] = useState<Id<"cmsMembers"> | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const canManage = viewerRole === "Owner";

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const reset = () => {
    setEmail("");
    setName("");
    setRole("Editor");
    setStatus("Active");
    setEditingId(null);
    setError("");
  };

  const startEdit = (member: Member) => {
    setEditingId(member._id);
    setEmail(member.email);
    setName(member.name);
    setRole(member.role);
    setStatus(member.status);
    setError("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManage) return;
    setError("");
    try {
      await saveMember({ email, name, role, status });
      setNotice(editingId ? "Access updated." : "Invite saved. They can sign in with WorkOS now.");
      reset();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save access.");
    }
  };

  return (
    <>
      <div className="admin-page-title">
        <div>
          <p className="admin-kicker">SECURITY · WORKOS AUTHKIT</p>
          <h1>Team &amp; access</h1>
          <p className="admin-title-sub">
            Decide who can sign in to the CMS and what they can change.
          </p>
        </div>
        <span className={`preview-badge${canManage ? " secure-cms-badge" : ""}`}>
          <i />
          {viewerRole.toUpperCase()} ACCESS
        </span>
      </div>

      <div className="preview-notice">
        <span>i</span>
        <p>
          <b>WorkOS handles sign-in; Convex enforces access.</b> Anyone added here can sign
          in with AuthKit using that verified email. The <code>CMS_ADMIN_EMAILS</code>{" "}
          deployment variable remains the permanent root allowlist.
        </p>
      </div>

      {!canManage && (
        <div className="admin-note" style={{ marginBottom: 16 }}>
          Only an Owner can invite people or change roles. Ask an owner for Editor access if
          you need to publish content.
        </div>
      )}
      {error && (
        <div className="form-error" role="alert" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}
      {notice && (
        <div className="admin-note" role="status" style={{ marginBottom: 16 }}>
          {notice}
        </div>
      )}

      {canManage && (
        <section className="admin-box" style={{ marginBottom: 16 }}>
          <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
            <div>
              <p className="admin-kicker">{editingId ? "EDIT ACCESS" : "INVITE A TEAMMATE"}</p>
              <h2>{editingId ? "Update this account" : "Add someone to the CMS"}</h2>
              <p>They must verify this email address in WorkOS before access is granted.</p>
            </div>
            {editingId && (
              <button className="admin-secondary" type="button" onClick={reset}>
                Cancel
              </button>
            )}
          </div>
          <form className="admin-form-grid" onSubmit={submit}>
            <label>
              Email address
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@organisation.com"
              />
            </label>
            <label>
              Display name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Optional"
              />
            </label>
            <label>
              Role
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as Member["role"])}
              >
                <option value="Owner">Owner</option>
                <option value="Editor">Editor</option>
                <option value="Viewer">Viewer</option>
              </select>
              <small>{roleCopy[role]}</small>
            </label>
            <label>
              Status
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as Member["status"])}
              >
                <option value="Active">Active</option>
                <option value="Disabled">Disabled</option>
              </select>
            </label>
            <div className="admin-form-actions">
              <button className="admin-primary" type="submit">
                {editingId ? "Save access" : "Add team member"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="admin-box">
        <div className="admin-subhead" style={{ padding: "16px 18px 0" }}>
          <div>
            <p className="admin-kicker">PEOPLE</p>
            <h2>{data?.members.length ?? 0} CMS accounts</h2>
          </div>
          <span className="status-chip status-published">WorkOS verified</span>
        </div>
        <div className="access-list">
          {data === undefined ? (
            <div className="partner-admin-empty">Loading access list…</div>
          ) : (
            <>
              {data.rootEmails.map((rootEmail) => (
                <div className="access-row" key={rootEmail}>
                  <span className="access-identity">
                    <b>{rootEmail === viewerEmail ? `${rootEmail} (you)` : rootEmail}</b>
                    <small>Root allowlist · CMS_ADMIN_EMAILS</small>
                  </span>
                  <span className="access-badge access-badge-root">Root Owner</span>
                  <span className="access-badge access-badge-active">Active</span>
                  <span className="access-identity">
                    <small>Permanent access from the deployment variable</small>
                  </span>
                  <span />
                </div>
              ))}
              {data.members.map((member) => (
                <div className="access-row" key={member._id}>
                  <span className="access-identity">
                    <b>
                      {member.name}
                      {member.email === viewerEmail ? " (you)" : ""}
                    </b>
                    <small>{member.email}</small>
                  </span>
                  <span className={`access-badge access-badge-${member.role.toLowerCase()}`}>
                    {member.role}
                  </span>
                  <span
                    className={`access-badge access-badge-${member.status.toLowerCase()}`}
                  >
                    {member.status}
                  </span>
                  <span className="access-identity">
                    <small>
                      {member.lastSeenAt
                        ? `Last seen ${new Date(member.lastSeenAt).toLocaleDateString()}`
                        : "Has not signed in yet"}
                    </small>
                  </span>
                  <span className="access-actions">
                    {canManage && (
                      <>
                        <button type="button" onClick={() => startEdit(member)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="row-delete-action"
                          onClick={() => {
                            if (window.confirm(`Remove CMS access for ${member.email}?`)) {
                              void deleteMember({ id: member._id }).catch((deleteError: unknown) =>
                                setError(
                                  deleteError instanceof Error
                                    ? deleteError.message
                                    : "Unable to remove access.",
                                ),
                              );
                            }
                          }}
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      </section>
    </>
  );
}
