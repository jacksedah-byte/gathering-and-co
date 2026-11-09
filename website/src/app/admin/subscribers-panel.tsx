"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

type Subscriber = {
  _id: Id<"subscribers">;
  email: string;
  source: string;
  status: "Subscribed" | "Unsubscribed";
  createdAt: number;
  updatedAt: number;
};

export default function SubscribersPanel() {
  const subscribers = useQuery(api.cms.listSubscribers) as Subscriber[] | undefined;
  const updateStatus = useMutation(api.cms.updateSubscriberStatus);
  const deleteSubscriber = useMutation(api.cms.deleteSubscriber);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  const visible = useMemo(() => {
    let list = subscribers ?? [];
    if (filter !== "All") list = list.filter((subscriber) => subscriber.status === filter);
    const search = query.trim().toLowerCase();
    if (search) {
      list = list.filter((subscriber) =>
        `${subscriber.email} ${subscriber.source}`.toLowerCase().includes(search),
      );
    }
    return list;
  }, [subscribers, filter, query]);

  const subscribed = subscribers?.filter((subscriber) => subscriber.status === "Subscribed").length ?? 0;
  const unsubscribed = (subscribers?.length ?? 0) - subscribed;
  const thisMonth =
    subscribers?.filter((subscriber) => {
      const now = new Date();
      const created = new Date(subscriber.createdAt);
      return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
    }).length ?? 0;

  const exportCsv = () => {
    const rows = [
      ["Email", "Status", "Source", "Joined"],
      ...visible.map((subscriber) => [
        subscriber.email,
        subscriber.status,
        subscriber.source,
        new Date(subscriber.createdAt).toISOString(),
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `gathering-co-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="admin-page-title">
        <div>
          <p className="admin-kicker">AUDIENCE · NEWSLETTER</p>
          <h1>Subscribers</h1>
          <p className="admin-title-sub">
            People who joined through the footer newsletter, stored in Convex.
          </p>
        </div>
        <div className="admin-subhead-actions">
          <button className="admin-secondary" type="button" onClick={exportCsv} disabled={!visible.length}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="subscriber-summary">
        <span>
          Total
          <b>{subscribers?.length ?? 0}</b>
        </span>
        <span>
          Subscribed
          <b>{subscribed}</b>
        </span>
        <span>
          Unsubscribed
          <b>{unsubscribed}</b>
        </span>
        <span>
          New this month
          <b>{thisMonth}</b>
        </span>
      </div>

      <div className="admin-list-controls">
        <label className="admin-search">
          <span>⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search subscribers…"
          />
        </label>
        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="All">All status</option>
          <option value="Subscribed">Subscribed</option>
          <option value="Unsubscribed">Unsubscribed</option>
        </select>
      </div>

      <section className="admin-box">
        <div className="subscriber-list">
          {subscribers === undefined ? (
            <div className="partner-admin-empty">Loading subscribers…</div>
          ) : visible.length === 0 ? (
            <div className="partner-admin-empty">
              No subscribers yet. Add the newsletter form help copy in Website settings so
              visitors know what they are joining.
            </div>
          ) : (
            visible.map((subscriber) => (
              <div className="subscriber-row" key={subscriber._id}>
                <span>
                  <b>{subscriber.email}</b>
                  <br />
                  <small>via {subscriber.source}</small>
                </span>
                <select
                  aria-label={`Status for ${subscriber.email}`}
                  value={subscriber.status}
                  onChange={(event) =>
                    void updateStatus({
                      id: subscriber._id,
                      status: event.target.value as Subscriber["status"],
                    })
                  }
                >
                  <option value="Subscribed">Subscribed</option>
                  <option value="Unsubscribed">Unsubscribed</option>
                </select>
                <small>Joined {new Date(subscriber.createdAt).toLocaleDateString()}</small>
                <small>Updated {new Date(subscriber.updatedAt).toLocaleDateString()}</small>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete ${subscriber.email} from the subscriber list?`)) {
                      void deleteSubscriber({ id: subscriber._id });
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}
