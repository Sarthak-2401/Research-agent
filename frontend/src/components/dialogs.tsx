import {
  fresh,
  intern,
  priority,
  applied,
  url,
  type StartupDraft,
  type StartupRecord,
} from "../lib/domain.tsx";
import type { api as request } from "../lib/api.tsx";

function select<T extends Element>(
  selector: string,
  root: ParentNode = document,
): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing dialog element: ${selector}`);
  return element;
}
const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const fmt = (d: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(d));
const link = (label: string, href: string) =>
  url(href)
    ? '<a href="' +
      esc(url(href)) +
      '" target="_blank" rel="noreferrer">' +
      esc(label) +
      " ↗</a>"
    : esc(label);
const pill = (x: string) =>
  '<span class="pill ' +
  x.toLowerCase().replaceAll(" ", "-") +
  '">' +
  esc(x) +
  "</span>";
const options = (xs: readonly string[], selected: string) =>
  xs
    .map(
      (x) =>
        "<option" +
        (x === selected ? " selected" : "") +
        ">" +
        esc(x) +
        "</option>",
    )
    .join("");
export function modal(
  context: {
    rows: StartupRecord[];
    api: typeof request;
    notify: (message: string) => void;
    setRows: (rows: StartupRecord[]) => void;
  },
  value: string,
) {
  const { api, notify: toast, setRows } = context;
  let rows = context.rows;
  const detail = select<HTMLDialogElement>("#detail"),
    editor = select<HTMLDialogElement>("#editor");
  const render = () => setRows(rows);
  const closeButton =
    '<button type="button" class="button secondary" data-close aria-label="Close">✕</button>';
  function bindClose(d: HTMLDialogElement) {
    select<HTMLButtonElement>("[data-close]", d).onclick = () => d.close();
  }
  function show(id: string) {
    const r = rows.find((r) => r.id === id);
    if (!r) return;
    const persons = (g: string) =>
      r.people
        .filter((p) => p.group === g)
        .map(
          (p) =>
            '<div class="block"><strong>' +
            esc(p.name) +
            "</strong> " +
            esc(p.role) +
            '<div class="row">' +
            p.profiles
              .map((h) =>
                link(h.platform + (h.rank ? " (#" + h.rank + ")" : ""), h.url),
              )
              .join("") +
            "</div>" +
            p.profiles
              .filter((h) => h.note)
              .map(
                (h) =>
                  '<p class="muted">' +
                  esc(h.platform + " — " + h.note) +
                  "</p>",
              )
              .join("") +
            "</div>",
        )
        .join("") || '<p class="muted">Not Found</p>';
    const search = (s: string, q: string) =>
      link(
        s,
        "https://www.google.com/search?q=" +
          encodeURIComponent(r.name + " " + q),
      );
    detail.innerHTML =
      '<div class="modal-head row split"><div><small class="muted">' +
      esc(r.sector) +
      "</small><h2>" +
      esc(r.name) +
      "</h2></div>" +
      closeButton +
      '</div><div class="modal-body"><p>' +
      esc(r.theme || "Company theme not verified.") +
      '</p><div class="row">' +
      [r.intern, r.priority, r.applied].map(pill).join("") +
      "</div><section><h3>Funding and round history</h3>" +
      rows
        .filter((x) => x.name.toLowerCase() === r.name.toLowerCase())
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(
          (x) =>
            '<div class="row split"><span>' +
            fmt(x.date) +
            " · " +
            esc(
              [x.amount, x.round].filter(Boolean).join(" / ") || "Not Found",
            ) +
            "</span>" +
            (x.id === id
              ? ""
              : '<button class="button secondary" data-round="' +
                esc(x.id) +
                '">View round</button>') +
            "</div>",
        )
        .join("") +
      "</section><section><h3>Outreach rationale</h3><p>" +
      esc(r.rationale || "No rationale recorded.") +
      '</p><label class="field">Application status<select id="quick">' +
      options(applied, r.applied) +
      '</select></label></section><div class="grid"><section><h3>Founders</h3>' +
      persons("Founder") +
      "</section><section><h3>Technical leadership</h3>" +
      persons("Technical") +
      "</section></div><section><h3>Sources and evidence</h3>" +
      (r.sources
        .map(
          (s) =>
            '<div class="lead"><small class="muted">' +
            esc(s.kind) +
            "</small><strong>" +
            link(s.label, s.url) +
            "</strong>" +
            esc(s.note) +
            "</div>",
        )
        .join("") || '<p class="muted">No sources recorded.</p>') +
      '</section><section><h3>Continue research</h3><div class="row">' +
      search("Leadership profiles", "founder CTO site:linkedin.com/in") +
      search(
        "Technical internships",
        "software engineering internship careers",
      ) +
      search("GitHub", "founder site:github.com") +
      search("X", "founder site:x.com") +
      "</div></section>" +
      (r.notes ? "<section><h3>Notes</h3>" + esc(r.notes) + "</section>" : "") +
      '</div><div class="modal-foot row split"><button class="button secondary danger" id="delete">Delete record</button><button class="button" id="edit">Edit research</button></div>';
    bindClose(detail);
    if (!detail.open) detail.showModal();
    detail
      .querySelectorAll<HTMLButtonElement>("[data-round]")
      .forEach((b) => (b.onclick = () => show(b.dataset.round ?? "")));
    select<HTMLButtonElement>("#edit").onclick = () => edit(r);
    select<HTMLSelectElement>("#quick").onchange = async (e) => {
      const field = e.currentTarget as HTMLSelectElement;
      try {
        rows = await api<StartupRecord[]>("save", {
          ...r,
          applied: field.value,
        });
        render();
        show(id);
        toast("Application status saved.");
      } catch (err) {
        field.value = r.applied;
        toast(err.message);
      }
    };
    select<HTMLButtonElement>("#delete").onclick = async () => {
      if (!confirm("Delete this funding record from the local workspace?"))
        return;
      try {
        rows = await api<StartupRecord[]>("delete", { id });
        detail.close();
        render();
        toast("Record deleted.");
      } catch (e) {
        toast(e.message);
      }
    };
  }
  const field = (
    label: string,
    k: string,
    v: string,
    type: string | string[] = "text",
  ) =>
    '<label class="field ' +
    (type === "textarea" ? "full" : "") +
    '">' +
    label +
    (Array.isArray(type)
      ? '<select data-key="' + k + '">' + options(type, v) + "</select>"
      : type === "textarea"
        ? '<textarea data-key="' + k + '">' + esc(v) + "</textarea>"
        : '<input data-key="' +
          k +
          '" type="' +
          type +
          '" value="' +
          esc(v) +
          '" ' +
          (["name", "date"].includes(k) ? "required" : "") +
          ">") +
    "</label>";
  const sourceKinds = [
    "Funding",
    "Leadership",
    "Internship recruitment",
    "Internship workforce",
    "Internship research",
    "Hiring",
    "Other",
  ];
  function edit(input?: StartupDraft) {
    const draft = structuredClone(input || fresh());
    function paint() {
      editor.innerHTML =
        '<form id="form"><div class="modal-head row split"><div><h2>' +
        (draft.id ? "Edit research" : "Add startup") +
        '</h2><span class="muted">Use public sources and record what they establish.</span></div>' +
        closeButton +
        '</div><div class="modal-body"><section><h3>Company and funding</h3><div class="grid">' +
        field("Company name", "name", draft.name) +
        field("Sector", "sector", draft.sector) +
        field("Funding date", "date", draft.date, "date") +
        field("Round", "round", draft.round) +
        field("Funding amount", "amount", draft.amount) +
        field("Main theme", "theme", draft.theme, "textarea") +
        '</div></section><section><h3>Internships and outreach</h3><p class="muted">Yes requires a hiring or workforce signal. Use No after a reasonable search, or Not Verified when evidence is insufficient.</p><div class="grid">' +
        field("Internship status", "intern", draft.intern, intern) +
        field("Outreach priority", "priority", draft.priority, priority) +
        field("Application status", "applied", draft.applied, applied) +
        field("Priority rationale", "rationale", draft.rationale, "textarea") +
        field("Research notes", "notes", draft.notes, "textarea") +
        '</div></section><section><div class="row split"><h3>People and public profiles</h3><button type="button" class="button secondary" data-action="person">＋ Add person</button></div><p class="muted">Leave a profile unranked until you can cite recent activity.</p>' +
        draft.people
          .map(
            (p, i) =>
              '<div class="block" data-person="' +
              i +
              '"><div class="grid">' +
              field("Full name", "name", p.name) +
              field("Designation", "role", p.role) +
              field("Category", "group", p.group, ["Founder", "Technical"]) +
              '<button type="button" class="button secondary danger" data-action="removePerson:' +
              i +
              '">Remove person</button></div>' +
              p.profiles
                .map(
                  (h, j) =>
                    '<div class="block grid" data-profile="' +
                    j +
                    '">' +
                    field("Platform", "platform", h.platform) +
                    field("Profile URL", "url", h.url, "url") +
                    field("Activity rank", "rank", h.rank, ["", "1", "2"]) +
                    field("Activity evidence and date", "note", h.note) +
                    '<button type="button" class="button secondary danger" data-action="removeProfile:' +
                    i +
                    ":" +
                    j +
                    '">Remove profile</button></div>',
                )
                .join("") +
              '<button type="button" class="button secondary" data-action="profile:' +
              i +
              '">＋ Add profile</button></div>',
          )
          .join("") +
        '</section><section><div class="row split"><h3>Source links</h3><button type="button" class="button secondary" data-action="source">＋ Add source</button></div>' +
        draft.sources
          .map(
            (s, i) =>
              '<div class="block grid" data-source="' +
              i +
              '">' +
              field(
                "Evidence type",
                "kind",
                s.kind,
                sourceKinds.includes(s.kind)
                  ? sourceKinds
                  : [...sourceKinds, s.kind],
              ) +
              field("Source title", "label", s.label) +
              field("Source URL", "url", s.url, "url") +
              field("What it supports", "note", s.note) +
              '<button type="button" class="button secondary danger" data-action="removeSource:' +
              i +
              '">Remove source</button></div>',
          )
          .join("") +
        '</section></div><div class="modal-foot row split"><span class="error" id="form-error" role="alert"></span><button class="button" type="submit">Save startup</button></div></form>';
      bindClose(editor);
      editor
        .querySelectorAll<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >("[data-key]")
        .forEach(
          (el) =>
            (el.oninput = () => {
              const a = el.closest<HTMLElement>("[data-person]"),
                b = el.closest<HTMLElement>("[data-profile]"),
                c = el.closest<HTMLElement>("[data-source]");
              const obj = b
                ? draft.people[Number(a?.dataset.person)].profiles[
                    Number(b.dataset.profile)
                  ]
                : a
                  ? draft.people[Number(a.dataset.person)]
                  : c
                    ? draft.sources[Number(c.dataset.source)]
                    : draft;
              if (el.dataset.key)
                Object.assign(obj, { [el.dataset.key]: el.value });
            }),
        );
      editor.querySelectorAll<HTMLButtonElement>("[data-action]").forEach(
        (b) =>
          (b.onclick = () => {
            const [action, personIndex, profileIndex] = (
              b.dataset.action ?? ""
            ).split(":");
            const i = Number(personIndex);
            const j = Number(profileIndex);
            const scroll = editor.scrollTop;
            if (action === "person")
              draft.people.push({
                name: "",
                role: "",
                group: "Founder",
                profiles: [],
              });
            if (action === "profile")
              draft.people[i].profiles.push({
                platform: "",
                url: "",
                rank: "",
                note: "",
              });
            if (action === "source")
              draft.sources.push({
                kind: "Funding",
                label: "",
                url: "",
                note: "",
              });
            if (action === "removePerson") draft.people.splice(i, 1);
            if (action === "removeProfile")
              draft.people[i].profiles.splice(j, 1);
            if (action === "removeSource") draft.sources.splice(i, 1);
            paint();
            editor.scrollTop = scroll;
          }),
      );
      select<HTMLFormElement>("#form").onsubmit = async (e) => {
        e.preventDefault();
        const btn = e.submitter as HTMLButtonElement | null;
        if (!btn) return;
        btn.disabled = true;
        try {
          rows = await api<StartupRecord[]>("save", draft);
          editor.close();
          render();
          if (detail.open && draft.id) show(draft.id);
          toast("Research saved.");
        } catch (e) {
          select<HTMLElement>("#form-error").textContent = e.message;
          btn.disabled = false;
        }
      };
    }
    paint();
    editor.showModal();
    editor.scrollTop = 0;
  }

  show(value);
}
