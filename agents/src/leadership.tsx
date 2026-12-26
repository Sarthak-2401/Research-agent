import { decode, get } from "./network.tsx";
import { key, unique } from "./records.tsx";
import { ref } from "./reference.tsx";

const technical: Record<string, [string, string, string]> = {
  humanizetechai: [
    "Raja Roy",
    "Co-founder and CTO",
    "https://www.linkedin.com/posts/raja-roy-97508b4_the-vibe-of-new-york-city-brings-speed-technology-activity-7382440581605511168-QClX",
  ],
  oolka: ["Tanay Sarkar", "Backend software engineer", "tanaysarkar0408"],
  curium: [
    "Vishvak Murahari",
    "Co-founder · Machine learning research",
    "vishvak-murahari",
  ],
  farmart: ["Navnesh Ranjan", "Senior software engineer", "navneshranjan"],
  soketai: [
    "Mayank Singh",
    "Co-founder and Chief Science Officer",
    "mayank-singh-b591a818",
  ],
  humynlabs: [
    "Karthik Arumugam",
    "Principal engineer",
    "karthikarumugam26061998",
  ],
  scimplify: ["Kartikey Gautam", "Technical lead", "kartikey-gautam"],
  metafin: ["Samir Agarwal", "Engineering leadership", "samir-agarwal-4329a61"],
  zfunds: ["Ujjwal", "Software development engineer", "ujjwal-ujjwal-dev"],
};
const profile = (url: string) => ({
  url,
  platform: /linkedin\.com\/posts\//.test(url)
    ? "LinkedIn post"
    : /linkedin\.com/.test(url)
      ? "LinkedIn"
      : /github\.com/.test(url)
        ? "GitHub"
        : "X",
  note: "",
  rank: "",
});
export function addPerson(
  r: any,
  name: string,
  role: string,
  group: string,
  links: any[],
) {
  let p = r.people.find(
    (x: any) => key(x.name) === key(name) && x.group === group,
  );
  if (!p) {
    p = { name, role, group, profiles: [] };
    r.people.push(p);
  }
  p.role ||= role;
  p.profiles = unique([...p.profiles, ...links]);
}
export function referral(r: any, company: any = {}) {
  const k = key(r.name);
  for (const [name, role, slug] of ref.contacts[k] || [])
    addPerson(r, name, role, /CTO/i.test(role) ? "Technical" : "Founder", [
      profile(`https://in.linkedin.com/in/${slug}`),
    ]);
  if (technical[k]) {
    const [name, role, slug] = technical[k];
    addPerson(r, name, role, "Technical", [
      profile(
        slug.startsWith("https://")
          ? slug
          : `https://www.linkedin.com/in/${slug}`,
      ),
      ...(k === "curium" ? [profile("https://github.com/vmurahari3")] : []),
    ]);
  }
  for (const f of company.founders || []) {
    if (!f.is_active || !f.full_name) continue;
    const role = f.title || "Founder",
      links = ["linkedin_url", "twitter_url", "github_url"]
        .map((a) => f[a])
        .filter(
          (u: string) =>
            u &&
            /^https?:\/\/(?:(?:[a-z]+\.)?linkedin\.com\/in\/[^/?#]+|(?:www\.)?(?:twitter|x|github)\.com\/[\w-]+)\/?$/i.test(
              u,
            ),
        )
        .map(profile);
    addPerson(
      r,
      f.full_name,
      role,
      /CTO|technical|engineering|chief technology/i.test(role)
        ? "Technical"
        : "Founder",
      links,
    );
  }
  for (const match of r.text?.matchAll(
    /(?:Founded|Co-founded)(?: in \d{4})? by ([A-Z][\w-]+ [A-Z][\w-]+(?:(?:, | and )[A-Z][\w-]+)*)[,.]/g,
  ) || [])
    for (const name of match[1].split(/, | and /))
      addPerson(r, name, "Founder", "Founder", []);
}
const cache = new Map<string, { time: number; value: any }>();
export async function lookup(name: string) {
  const now = Date.now();
  let index = cache.get("yc-index");
  if (!index || now - index.time > 86400000) {
    const json = JSON.parse(
      await get("https://yc-oss.github.io/api/companies/all.json"),
    );
    const map = new Map<string, string[]>();
    for (const c of json)
      if (c.status === "Active" && /\bIndia\b/.test(c.all_locations || "")) {
        const k = key(c.name);
        map.set(k, [...(map.get(k) || []), c.slug]);
      }
    cache.set("yc-index", { time: now, value: map });
    index = cache.get("yc-index");
  }
  const slugs = index!.value.get(key(name)) || [];
  if (slugs.length !== 1 || !/^[a-z0-9-]+$/.test(slugs[0])) return [{}, [], []];
  const url = `https://www.ycombinator.com/companies/${slugs[0]}`;
  let page = cache.get(url);
  if (!page || now - page.time > 120000) {
    page = { time: now, value: await get(url) };
    cache.set(url, page);
  }
  const encoded = page.value.match(/data-page="([^"]+)"/)?.[1];
  if (!encoded) return [{}, [], []];
  const props = JSON.parse(decode(encoded)).props;
  if (key(props.company.name) !== key(name)) throw Error("Company mismatch");
  const jobs = (props.jobPostings || [])
    .filter((j: any) => j.title && j.url?.startsWith("/companies/"))
    .map((j: any) => [j.title, "https://www.ycombinator.com" + j.url]);
  return [
    props.company,
    jobs,
    [
      {
        kind: "Leadership",
        label: "Y Combinator",
        url,
        note: "Public company and team page",
      },
    ],
  ];
}
