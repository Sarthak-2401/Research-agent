import React, { useState } from "react";
import { Badge, Filter, Hero } from "../components/WorkspaceUI.tsx";
import {
  applied,
  intern,
  priority,
  type ScanStatus,
  type StartupRecord,
} from "../lib/domain.tsx";
import { formatDate, formatRound } from "../lib/format.tsx";

export function Directory({
  all,
  pipeline,
  open,
  feed,
  busy,
  sync,
}: {
  all: StartupRecord[];
  pipeline: boolean;
  open: (id: string) => void;
  feed: ScanStatus;
  busy: boolean;
  sync: () => void;
}) {
  const [filters, set] = useState({
    q: "",
    intern: "",
    priority: "",
    applied: "",
    window: "",
    sort: "",
  });
  const setOne = (k: keyof typeof filters) => (v: string) =>
    set((f) => ({ ...f, [k]: v }));
  const active = all.filter((r) => r.applied !== "No"),
    base = pipeline ? active : all;
  const stats = pipeline
    ? [
        [
          active.length,
          "Tracked companies",
          "Companies on your shortlist",
          "▣",
        ],
        [
          active.filter((r) => r.applied === "Planning to Apply").length,
          "Planning to apply",
          "Applications to prepare",
          "◷",
        ],
        [
          active.filter((r) => r.applied === "Yes").length,
          "Applied",
          "Marked as submitted",
          "✓",
        ],
      ]
    : [
        [all.length, "Funded startups", "Latest record per company", "▤"],
        [
          all.filter((r) => r.intern === "Yes").length,
          "Internship signals",
          "Recruitment or workforce evidence",
          "↗",
        ],
        [
          all.filter((r) => r.priority === "High").length,
          "High priority",
          "Strongest outreach candidates",
          "◆",
        ],
        [active.length, "Application tracker", "Planned or submitted", "▣"],
      ];
  const cutoff = new Date();
  cutoff.setUTCMonth(
    cutoff.getUTCMonth() - parseInt(filters.window || "0", 10),
  );
  const visible = base.filter(
    (r) =>
      [r.name, r.sector, r.theme, ...r.people.map((p) => p.name)]
        .join(" ")
        .toLowerCase()
        .includes(filters.q.trim().toLowerCase()) &&
      (["intern", "priority", "applied"] as const).every(
        (k) => !filters[k] || filters[k] === r[k],
      ) &&
      (!filters.window || r.date >= cutoff.toISOString().slice(0, 10)),
  );
  if (filters.sort === "Priority first")
    visible.sort(
      (a, b) => priority.indexOf(a.priority) - priority.indexOf(b.priority),
    );
  if (filters.sort === "Company A–Z")
    visible.sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <Hero
        tag={pipeline ? "APPLICATION WORKSPACE" : "INDIA STARTUP INTELLIGENCE"}
        title={pipeline ? "Application tracker" : "Startup directory"}
        desc={
          pipeline
            ? "Review your shortlist and update application progress."
            : "Recently funded tech teams, including companies with software potential before a vacancy appears."
        }
      >
        <button
          className="button secondary"
          disabled={busy}
          onClick={() => sync()}
        >
          {busy ? "Checking…" : "↻ Run research"}
        </button>
      </Hero>
      <Status {...{ feed, busy }} />
      <div className="metrics">
        {stats.map(([n, t, d, i]) => (
          <div className="metric" key={t}>
            <label>
              {t}
              <span>{i}</span>
            </label>
            <strong>{n}</strong>
            <small>{d}</small>
          </div>
        ))}
      </div>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>{pipeline ? "Your applications" : "Research directory"}</h2>
            <span className="muted">
              {pipeline
                ? "Set a company to Planning to Apply or Yes to track it here."
                : "Last 90 days. Open a company for evidence and referral profiles."}
            </span>
          </div>
        </div>
        <div className="filters">
          <input
            aria-label="Search directory"
            placeholder="Search company, sector, or founder…"
            value={filters.q}
            onChange={(e) => setOne("q")(e.target.value)}
          />
          {(
            [
              ["Internship status", intern, "intern"],
              ["Outreach priority", priority, "priority"],
              [
                "Application status",
                pipeline ? applied.slice(1) : applied,
                "applied",
              ],
              ["Funding window", ["1 month", "2 months", "3 months"], "window"],
              ["Newest first", ["Priority first", "Company A–Z"], "sort"],
            ] as const
          ).map(([label, items, k]) => (
            <Filter
              key={k}
              {...{ label, items }}
              value={filters[k]}
              onChange={setOne(k)}
            />
          ))}
        </div>
        {visible.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {[
                      "Company",
                      "Latest funding",
                      "Opportunity",
                      "Priority",
                      "Applied",
                      "Details",
                    ].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <button className="company" onClick={() => open(r.id)}>
                          <span
                            className="avatar"
                            style={
                              {
                                "--h": (r.name.charCodeAt(0) * 33) % 360,
                              } as React.CSSProperties
                            }
                          >
                            {r.name.slice(0, 2).toUpperCase()}
                          </span>
                          <span className="stack">
                            {r.name}
                            <small>{r.sector || "Sector unverified"}</small>
                          </span>
                        </button>
                      </td>
                      <td className="stack">
                        <strong>{formatRound(r)}</strong>
                        <small>{formatDate(r.date)}</small>
                      </td>
                      <td>
                        <span className="stack">
                          <Badge value={signal(r)} />
                          <small>
                            {r.people.filter((p) => p.profiles.length).length}{" "}
                            direct contacts
                          </small>
                        </span>
                      </td>
                      <td>
                        <Badge value={r.priority} />
                      </td>
                      <td>
                        <Badge value={r.applied} />
                      </td>
                      <td>
                        <button
                          className="button secondary"
                          onClick={() => open(r.id)}
                          aria-label={"Open " + r.name}
                        >
                          ↗
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="foot">
              Showing {visible.length} of {base.length} companies
            </div>
          </>
        ) : (
          <div className="empty">
            <h2>No companies to show</h2>
            <p className="muted">Adjust your filters or add a startup.</p>
          </div>
        )}
      </section>
    </>
  );
}
function signal(r: StartupRecord) {
  return r.intern === "Yes"
    ? "Internship evidence"
    : r.sources.some((x) => x.kind === "Hiring")
      ? "Engineering roles"
      : r.rationale.startsWith("Technical team growth")
        ? "Team growing"
        : "Software potential";
}
function Status({ feed, busy }: { feed: ScanStatus; busy: boolean }) {
  const failed = feed.sources?.filter((s) => s.error).length || 0;
  return (
    <div className="status row split" role="status">
      <span>
        {busy
          ? "Research running…"
          : feed.error ||
            (!feed.checkedAt
              ? "Waiting for first scan"
              : "Checked " +
                new Date(feed.checkedAt).toLocaleTimeString() +
                " · " +
                feed.examined +
                " funding candidates scanned")}
      </span>
      <span>
        {failed ? failed + " feeds unavailable · " : ""}
        Updates every 2 min
      </span>
    </div>
  );
}
