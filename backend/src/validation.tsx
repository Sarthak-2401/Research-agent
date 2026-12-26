import { randomUUID } from "node:crypto";
import { key, valid } from "../../agents/src/records.tsx";

export function validateRecord(x: any) {
  const r: any = {};
  for (const k of "name date theme sector amount round notes rationale".split(
    " ",
  ))
    r[k] = String(x?.[k] || "")
      .trim()
      .slice(0, 5000);
  if (
    !key(r.name) ||
    !/^\d{4}-\d\d-\d\d$/.test(r.date) ||
    new Date(r.date + "T00:00:00Z").toISOString().slice(0, 10) !== r.date
  )
    throw Error("Check company name and date.");
  for (const [k, options] of Object.entries({
    intern: ["Not Verified", "Yes", "No"],
    priority: ["Low", "Medium", "High"],
    applied: ["No", "Planning to Apply", "Yes"],
  })) {
    r[k] = x[k] ?? (options as string[])[0];
    if (!(options as string[]).includes(r[k])) throw Error(`Invalid ${k}`);
  }
  r.id = x.id || randomUUID();
  r.people = [];
  r.sources = [];
  r.automatic = !!x.automatic;
  for (const s of x.sources || []) {
    if (!valid(s.url)) throw Error("Check source URL.");
    r.sources.push({
      url: s.url,
      kind: String(s.kind || "Other"),
      label: String(s.label || new URL(s.url).hostname),
      note: String(s.note || ""),
    });
  }
  if (
    r.intern !== "Not Verified" &&
    !r.sources.some((s: any) => s.kind.startsWith("Internship"))
  )
    throw Error("Include internship evidence.");
  for (const p of x.people || []) {
    const profiles = [];
    const ranks = new Set();
    for (const h of p.profiles || []) {
      if (!valid(h.url) || !h.platform)
        throw Error("Check profile link and platform.");
      const rank = String(h.rank || "");
      if (rank && (!["1", "2"].includes(rank) || ranks.has(rank) || !h.note))
        throw Error("Use unique ranks with activity evidence.");
      if (rank) ranks.add(rank);
      profiles.push({
        url: h.url,
        platform: String(h.platform),
        note: String(h.note || ""),
        rank,
      });
    }
    const group = p.group === "Technical" ? "Technical" : "Founder";
    let person = r.people.find(
      (q: any) => key(q.name) === key(p.name) && q.group === group,
    );
    if (!person) {
      person = {
        name: String(p.name),
        role: String(p.role || ""),
        group,
        profiles: [],
      };
      r.people.push(person);
    }
    person.profiles.push(...profiles);
  }
  return r;
}
