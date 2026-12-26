import type { StartupDraft } from "./domain.tsx";

export const formatDate = (x: string) =>
  new Date(x + "T00:00:00Z").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export const formatRound = (r: Pick<StartupDraft, "amount" | "round">) =>
  [r.amount, r.round].filter(Boolean).join(" / ") || "Not Found";
