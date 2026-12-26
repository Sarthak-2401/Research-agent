import React, { useEffect, useState } from "react";
import { modal } from "./components/dialogs.tsx";
import { api } from "./lib/api.tsx";
import { latest, type ScanStatus, type StartupRecord } from "./lib/domain.tsx";
import { Directory } from "./views/Directory.tsx";
import { Referrals } from "./views/Referrals.tsx";

const views = ["Startup directory", "Referral contacts", "Application tracker"];

export default function App() {
  const [rows, setRows] = useState<StartupRecord[]>([]),
    [view, viewTo] = useState(0),
    [busy, loading] = useState(false),
    [feed, setFeed] = useState<ScanStatus>({}),
    [message, notify] = useState(""),
    [dark, toggle] = useState(() => localStorage.getItem("theme") !== "light");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  async function sync(force = true) {
    loading(true);
    try {
      const f = await api<ScanStatus>(
        "discover?months=3" + (force ? "&refresh=1" : ""),
      );
      setFeed(f);
      setRows(await api<StartupRecord[]>("records"));
    } catch {
      setFeed((f) => ({
        ...f,
        error: "Refresh failed. Showing saved records.",
      }));
    } finally {
      loading(false);
    }
  }
  useEffect(() => {
    api<StartupRecord[]>("records")
      .then(setRows)
      .catch((e) => notify(e.message));
    sync(false);
    const id = setInterval(() => sync(false), 120000);
    return () => clearInterval(id);
  }, []);
  const all = latest(rows).filter(
    (r) =>
      Date.parse(r.date) >= Date.now() - 90 * 86400000 &&
      Date.parse(r.date) <= Date.now() &&
      r.sector !== "Consumer" &&
      !["Nabhdrishti Aerospace", "Astrobase Space Technologies"].includes(
        r.name,
      ),
  );
  const open = (id: string) => modal({ rows, api, notify, setRows }, id);
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => notify(""), 4000);
    return () => clearTimeout(id);
  }, [message]);

  return (
    <>
      <aside>
        <div className="brand">
          <span>◈</span>
          <div>
            Venture Signal<small>RESEARCH WORKSPACE</small>
          </div>
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav>
          {views.map((t, i) => (
            <button
              key={t}
              className={i === view ? "selected" : ""}
              onClick={() => viewTo(i)}
            >
              <i>{["▤", "◉", "▣"][i]}</i>
              {t}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <a href="/api/export">↓ &nbsp; Export workbook</a>
          <button
            onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(
                new Blob([JSON.stringify(rows, null, 2)], {
                  type: "application/json",
                }),
              );
              a.download = "venture-signal-backup.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            }}
          >
            ⇩ &nbsp; Download backup
          </button>
          <button
            onClick={() => document.getElementById("backup-file")?.click()}
          >
            ⇧ &nbsp; Import backup
          </button>
          <input
            id="backup-file"
            type="file"
            accept=".json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                const r = await api<StartupRecord[]>(
                  "import",
                  JSON.parse(await f.text()),
                );
                setRows(r);
                notify(r.length - rows.length + " new rounds imported.");
              } catch (e) {
                notify(e.message);
              }
            }}
          />
          <small>
            <b>●</b> Local workspace
          </small>
        </div>
      </aside>
      <main>
        <header>
          <span>
            Workspace <b> / </b> <strong>{views[view]}</strong>
          </span>
          <div className="row">
            <button className="button secondary" onClick={() => toggle(!dark)}>
              {dark ? "☀ Light mode" : "☾ Dark mode"}
            </button>
            <a className="button secondary" href="/api/export">
              ↓ Excel
            </a>
          </div>
        </header>
        <div className="content">
          {view === 1 ? (
            <Referrals {...{ all, open }} />
          ) : (
            <Directory
              key={view}
              all={view === 2 ? latest(rows) : all}
              pipeline={view === 2}
              {...{ open, feed, busy, sync }}
            />
          )}
        </div>
      </main>
      <dialog id="detail" />
      <dialog id="editor" />
      <div id="toast" role="status">
        {message}
      </div>
    </>
  );
}
