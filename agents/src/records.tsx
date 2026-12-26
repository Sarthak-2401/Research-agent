export const key = (s: string) =>
  String(s ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
export const valid = (value: string) => {
  try {
    const u = new URL(value);
    return (
      ["http:", "https:"].includes(u.protocol) && !u.username && !u.password
    );
  } catch {
    return false;
  }
};
export const recent = (r: any) => {
  const age = (Date.now() - Date.parse(r.date + "T00:00:00Z")) / 86400000;
  return age >= 0 && age < 90;
};
export const latest = (rows: any[]) =>
  [...rows]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((r, i, a) => a.findIndex((x) => key(x.name) === key(r.name)) === i);
export const unique = (items: any[], field = "url") => [
  ...new Map(items.map((x) => [x[field], x])).values(),
];
