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
