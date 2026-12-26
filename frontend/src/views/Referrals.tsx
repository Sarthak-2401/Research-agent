import React, { useState } from "react";
import { Hero } from "../components/WorkspaceUI.tsx";
import { url, type StartupRecord } from "../lib/domain.tsx";

export function Referrals({
  all,
  open,
}: {
  all: StartupRecord[];
  open: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const people = all
    .flatMap((r) =>
      r.people
        .filter((p) => p.profiles.length)
        .map((p) => ({ ...p, company: r.name, id: r.id })),
    )
    .filter((p) =>
      [p.company, p.name, p.role]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
  return (
    <>
      <Hero
        tag="PUBLIC PROFESSIONAL PROFILES"
        title="Referral contacts"
        desc="Founders and technical leaders at recently funded companies. Profile links do not imply that someone offers referrals."
      />
      <section className="panel">
        <div className="panel-head">
          <h2>{people.length} contacts</h2>
          <input
            aria-label="Find a contact"
            placeholder="Name, company or role"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="list">
          {people.map((p, i) => (
            <div key={i} className="lead row split">
              <div>
                <button className="company" onClick={() => open(p.id)}>
                  {p.name} · {p.company}
                </button>
                <span className="muted">{p.role || p.group}</span>
              </div>
              {p.profiles
                .filter((h) => url(h.url))
                .map((h) => (
                  <a
                    key={h.url}
                    href={url(h.url)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {h.platform} ↗
                  </a>
                ))}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
