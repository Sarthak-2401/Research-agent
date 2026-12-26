export const intern = ["Yes", "No", "Not Verified"],
  priority = ["High", "Medium", "Low"],
  applied = ["No", "Planning to Apply", "Yes"];
export const key = (s: string) =>
  String(s)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
export const url = (s: string) => {
  try {
    const u = new URL(s);
    return ["https:", "http:"].includes(u.protocol) &&
      !u.username &&
      !u.password
      ? u.href
      : "";
  } catch {
    return "";
  }
};
export const fresh = (): StartupDraft => ({
  name: "",
  theme: "",
  sector: "",
  amount: "",
  round: "",
  date: "",
  intern: "Not Verified",
  priority: "Low",
  applied: "No",
  people: [],
  sources: [],
  notes: "",
  rationale: "",
});
export const latest = (rows: StartupRecord[]) => {
  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date));
  const seen = new Set();
  return sorted.filter((r) => {
    const k = key(r.name);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

export interface Profile {
  platform: string;
  url: string;
  rank: string;
  note: string;
}
export interface Person {
  name: string;
  role: string;
  group: string;
  profiles: Profile[];
}
export interface Source {
  kind: string;
  label: string;
  url: string;
  note: string;
}
export interface StartupDraft {
  id?: string;
  name: string;
  theme: string;
  sector: string;
  amount: string;
  round: string;
  date: string;
  intern: string;
  priority: string;
  applied: string;
  people: Person[];
  sources: Source[];
  notes: string;
  rationale: string;
}
export interface StartupRecord extends StartupDraft {
  id: string;
}
export interface ScanStatus {
  checkedAt?: string;
  examined?: number;
  error?: string;
  sources?: { source: string; count: number; error?: string }[];
}
