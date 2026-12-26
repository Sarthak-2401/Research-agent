import { randomUUID } from "node:crypto";
import { decode, get } from "./network.tsx";
import { key, recent, valid } from "./records.tsx";
import { ref } from "./reference.tsx";

const tag = (body: string, name: string) =>
  decode(
    body
      .match(
        new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"),
      )?.[1]
      ?.replace(/<[^>]+>/g, " ")
      .trim() || "",
  );
const reject =
  /\b(?:weekly|roundup|reportedly|likely|in talks|plans to raise|target|fund [IVX]+|IPO|valuation jumps|funding news|venture fund|VC firm|buyout|acquires|debt facility|refinance|regulatory|approval|RBI|rumour|layoffs?|cuts jobs|offline presence|investor|subsidiary|fund manager|US-based|Singapore-based|UK-based|space world group|fundamentum|profitable insurance broker|grant|contract|order|loan facility|tender|prize|profit|revenue)\b/i;

export async function feeds() {
  const urls: Record<string, string> = {
    "Inc42 RSS": "https://inc42.com/feed/",
    "Entrackr RSS": "https://entrackr.com/rss",
    "Indian Startup News": "https://indianstartupnews.com/rss",
  };
  for (const domain of [
    "inc42.com",
    "entrackr.com",
    "yourstory.com",
    "economictimes.indiatimes.com",
    "vccircle.com",
    "techcrunch.com",
  ]) {
    const u = new URL("https://news.google.com/rss/search");
    u.search = new URLSearchParams({
      q: `site:${domain} India (AI OR software OR tech OR SaaS OR fintech OR robotics) (raises OR raised OR funding OR secures OR bags) after:${new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10)}`,
      hl: "en-IN",
      gl: "IN",
      ceid: "IN:en",
    }).toString();
    urls[domain] = u.href;
  }
  return Promise.all(
    Object.entries(urls).map(async ([source, url]) => {
      try {
        const xml = await get(url);
        const items = [
          ...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi),
        ].flatMap(([, b]) => {
          const title = tag(b, "title"),
            link = tag(b, "link"),
            d = new Date(tag(b, "pubDate"));
          if (!title || !valid(link) || !Number.isFinite(+d)) return [];
          const date = d.toISOString().slice(0, 10);
          if (!recent({ date })) return [];
          return [
            {
              title,
              link,
              date,
              source,
              summary: source.includes(".")
                ? ""
                : tag(b, "description").slice(0, 1800),
            },
          ];
        });
        return { source, count: items.length, items };
      } catch (e: any) {
        return { source, count: 0, items: [], error: e.message };
      }
    }),
  );
}
export function research(x: any) {
  const title = x.title.replace(/ - [^-]+$/, "").trim();
  if (!recent(x) || !valid(x.link) || reject.test(title)) return null;
  if (/techcrunch/i.test(x.source) && !/\bIndia[n]?\b/i.test(title))
    return null;
  const m = title.match(
    /^(.{1,105}?)\s+(?:has\s+)?(?:raises|raised|bags|secures|secured|lands|closes|nets|snags|collects|receives|gets|pockets)\s+(.*)/i,
  );
  if (!m) return null;
  const [, subject, rest] = m;
  const amount = rest.match(
    /^(?:(?:nearly|around|about|over|another|fresh|a|an|up to)\s+)*(?:US\$|\$|₹|Rs\.?\s*|INR\s*)\s*[\d,.]+(?:\s*(?:crores?|cr|millions?|mn|bn|billion|[kmb]|lakhs?))?\b/i,
  );
  if (
    !amount &&
    !/^(?:(?:pre-)?seed|series [A-Z]|fresh|strategic|undisclosed) (?:funding|round|investment)/i.test(
      rest,
    )
  )
    return null;
  let name = subject
    .replace(
      /^.*(?:, |:\s+|\b(?:startup|platform|firm|brand|based|company|maker|broker|unicorn|healthtech|fintech|wealthtech|edtech|insurtech)\s+)/i,
      "",
    )
    .trim()
    .replace(/^(?:India[’']s|Indian|AI|SaaS|Software|Tech)\s+/i, "");
  if (
    !/^[\w][\w &.'’+-]{0,43}$/.test(name) ||
    name.split(/\s+/).length > 5 ||
    /\b(fund|ventures|capital|startups|partners|investments|investors|based|backed|led|the|for|funding|VC|startup)\b/i.test(
      name,
    )
  )
    return null;
  const body = x.summary || "",
    theme =
      ref.known[key(name)] ||
      body.split(/(?<=[.!?])\s+/)[0]?.slice(0, 240) ||
      title,
    text = `${title} ${body.slice(0, 850)} ${theme}`;
  const sector = ref.rules.find(([, pattern]: any) =>
    new RegExp(pattern, "i").test(text),
  )?.[0];
  if (!sector || new RegExp(ref.physical, "i").test(text)) return null;
  const round =
    rest.match(
      /\b(?:pre[- ]?series [a-z]\d?|series [a-z]\d?|pre[- ]?seed|seed|strategic|growth)\b/i,
    )?.[0] || "";
  return {
    id: randomUUID(),
    name,
    sector,
    theme,
    amount: amount?.[0] || "",
    round,
    date: x.date,
    automatic: true,
    applied: "No",
    notes: "",
    people: [],
    sources: [
      {
        kind: "Funding",
        label: x.source,
        url: x.link,
        note: `${title} · Publication date used for the announcement.`,
      },
    ],
    text,
  };
}
