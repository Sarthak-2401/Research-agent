import http from "node:http";
import { randomUUID } from "node:crypto";
import {
  enrich,
  feeds,
  key,
  latest,
  merge,
  ref,
  research,
  recent,
  referral,
} from "../../agents/src/research.tsx";
import { workbook } from "./export.tsx";
import { databasePath, inboxPath, readJson, writeJson } from "./storage.tsx";
import { validateRecord } from "./validation.tsx";

let rows: any[] = await readJson(databasePath, ref.seed);
rows = rows.filter((r) => !r.automatic || recent(r));
let inbox: any[] = await readJson(inboxPath, []),
  scanAt = 0,
  scanPromise: Promise<void> | null = null,
  scanStatus: any = {};
for (const r of rows) if (recent(r)) referral(r);
await writeJson(databasePath, rows);
async function refresh(force: boolean) {
  if (scanPromise) return scanPromise;
  if (!force && Date.now() - scanAt < 110000) return;
  scanPromise = (async () => {
    const results = await feeds();
    const incoming = results.flatMap((x) => x.items);
    const byLink = new Map([...inbox, ...incoming].map((x) => [x.link, x]));
    inbox = [...byLink.values()].filter(recent);
    await writeJson(inboxPath, inbox);
    const drafts = latest(inbox.map(research).filter(Boolean));
    for (const d of drafts) await enrich(d);
    const before = rows.length;
    rows = merge(rows, drafts);
    await writeJson(databasePath, rows);
    scanAt = Date.now();
    scanStatus = {
      checkedAt: new Date(scanAt).toISOString(),
      sources: results.map(({ items, ...x }) => x),
      examined: drafts.length,
      failed: results.some((x) => x.error),
      added: rows.length - before,
    };
  })()
    .catch((e) => {
      scanStatus = { ...scanStatus, error: e.message };
      console.error("Research scan failed", e);
    })
    .finally(() => {
      scanPromise = null;
    });
  return scanPromise;
}
const send = (
  res: http.ServerResponse,
  data: any,
  code = 200,
  headers: any = {},
) => {
  const body = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data));
  res.writeHead(code, {
    "Content-Type": Buffer.isBuffer(data)
      ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      : "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(body);
};
async function body(req: http.IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const part of req) {
    const b = Buffer.from(part);
    size += b.length;
    if (size > 5_000_000) throw Error("Request exceeds 5 MB.");
    chunks.push(b);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url || "/", `http://${req.headers.host}`),
      route = u.pathname.replace(/^\/api\/?/, ""),
      method = req.method || "GET";
    if (!["localhost:4317", "127.0.0.1:4317"].includes(req.headers.host || ""))
      return send(res, { error: "Use the local app address." }, 403);
    if (method === "GET" && route === "records") return send(res, rows);
    if (method === "GET" && route === "discover") {
      await refresh(u.searchParams.get("refresh") === "1");
      return send(res, scanStatus);
    }
    if (method === "GET" && route === "export") {
      const file = await workbook(
        rows.filter(
          (r) =>
            recent(r) &&
            r.sector !== "Consumer" &&
            !["Nabhdrishti Aerospace", "Astrobase Space Technologies"].includes(
              r.name,
            ),
        ),
      );
      return send(res, file, 200, {
        "Content-Disposition": 'attachment; filename="venture-signal.xlsx"',
      });
    }
    if (method === "POST") {
      if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || ""))
        return send(res, { error: "JSON is required." }, 415);
      const input = await body(req);
      if (route === "save") {
        const r = validateRecord(input),
          old = rows.find((x) => x.id === input.id);
        if (
          rows.some(
            (x) =>
              x.id !== old?.id &&
              key(x.name) === key(r.name) &&
              x.date === r.date,
          )
        )
          throw Error("Duplicate funding round.");
        rows = [
          ...rows.filter((x) => x.id !== old?.id),
          {
            ...r,
            id: old?.id || randomUUID(),
            automatic: old?.automatic || false,
          },
        ];
      } else if (route === "delete") {
        rows = rows.filter((x) => x.id !== input.id);
      } else if (route === "import") {
        if (!Array.isArray(input))
          throw Error("Choose a Venture Signal JSON array.");
        const batch = input.map(validateRecord),
          seen = new Set(rows.map((r) => key(r.name) + r.date));
        for (const r of batch) {
          const k = key(r.name) + r.date;
          if (!seen.has(k)) {
            rows.push({ ...r, id: randomUUID() });
            seen.add(k);
          }
        }
      } else return send(res, { error: "Unknown route." }, 404);
      await writeJson(databasePath, rows);
      return send(res, rows);
    }
    send(res, { error: "Unknown route." }, 404);
  } catch (e: any) {
    send(res, { error: e.message || "Record unavailable." }, 400);
  }
});
server.listen(4317, "127.0.0.1", () =>
  console.log("Venture Signal API listening at http://127.0.0.1:4317"),
);
void refresh(false);
setInterval(() => void refresh(false), 120000).unref();
