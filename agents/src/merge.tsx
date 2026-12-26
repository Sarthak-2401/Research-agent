import { key, unique } from "./records.tsx";
import { addPerson } from "./leadership.tsx";
export function merge(rows: any[], drafts: any[]) {
  for (const d of drafts) {
    const old = rows
      .filter((r) => key(r.name) === key(d.name))
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!old) {
      rows.push(d);
      continue;
    }
    const delta = (Date.parse(d.date) - Date.parse(old.date)) / 86400000;
    if (delta > 7) {
      d.applied = old.applied;
      d.notes = old.notes;
      rows.push(d);
    } else if (delta >= -7) {
      for (const p of d.people)
        addPerson(old, p.name, p.role, p.group, p.profiles);
      old.sources = unique([...old.sources, ...d.sources]);
      if (old.automatic && delta >= 0)
        for (const f of [
          "date",
          "amount",
          "round",
          "theme",
          "sector",
          "priority",
          "intern",
          "rationale",
        ])
          old[f] = d[f] || old[f];
    }
  }
  return rows;
}
