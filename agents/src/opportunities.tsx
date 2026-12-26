import { lookup, referral } from "./leadership.tsx";

export async function enrich(r: any) {
  let company = {},
    jobs: any[] = [],
    sources: any[] = [];
  try {
    [company, jobs, sources] = await lookup(r.name);
  } catch (e: any) {
    console.error("Directory lookup", e.message);
  }
  r.sources.push(...sources);
  referral(r, company);
  for (const [title, url] of jobs) {
    if (
      !/\b(backend|frontend|full[ -]?stack|software|developer|machine learning|data engineer|data science|devops|AI engineer|SDE|ML engineer|cloud engineer|platform engineer|research engineer)\b/i.test(
        title,
      ) ||
      /closed|expired|no longer/i.test(title)
    )
      continue;
    r.sources.push({
      kind: /\bintern(ship)?\b/i.test(title)
        ? "Internship recruitment"
        : "Hiring",
      label: title,
      url,
      note: "Listed by Y Combinator. Check availability.",
    });
  }
  const kinds = new Set(r.sources.map((x: any) => x.kind)),
    growth =
      /\b(hiring|hires|recruiting|expand(?:ing)?|grow(?:ing)?|build(?:ing)?)\b.{0,65}\b(engineering team|tech team|developers?|engineers?|AI team|research team)\b/i.test(
        r.text || "",
      );
  const yes =
    kinds.has("Internship recruitment") || kinds.has("Internship workforce");
  r.intern = yes ? "Yes" : "Not Verified";
  r.priority = yes || growth || kinds.has("Hiring") ? "High" : "Medium";
  r.rationale = yes
    ? "Engineering internship evidence found."
    : kinds.has("Hiring")
      ? "Engineering role listed. Internship hiring is unconfirmed."
      : growth
        ? "Technical team growth reported. Internship hiring is unconfirmed."
        : "The product suggests software work. No engineering opening was verified.";
  delete r.text;
}
