export type Priority = "critical" | "high" | "normal" | "low";

export type LabelId =
  | "urgent"
  | "bug"
  | "fix"
  | "a-traiter"
  | "evolution"
  | "cadrage"
  | "a-tester"
  | "discovery";

export type TeamId =
  | "EC"
  | "EF"
  | "ROC"
  | "SMB"
  | "RCU"
  | "CDP"
  | "Arlequi"
  | "Dynamics";

export type DueStatus = "normal" | "soon" | "overdue";

export type LabelDef = { id: LabelId; name: string; priority: Priority };

export const LABELS: readonly LabelDef[] = [
  { id: "urgent", name: "Urgent", priority: "critical" },
  { id: "bug", name: "Bug", priority: "critical" },
  { id: "fix", name: "Fix", priority: "high" },
  { id: "a-traiter", name: "À traiter", priority: "high" },
  { id: "evolution", name: "Évolution", priority: "normal" },
  { id: "cadrage", name: "Cadrage", priority: "normal" },
  { id: "a-tester", name: "À tester", priority: "normal" },
  { id: "discovery", name: "Discovery", priority: "low" },
];

export const TEAMS: readonly TeamId[] = [
  "EC",
  "EF",
  "ROC",
  "SMB",
  "RCU",
  "CDP",
  "Arlequi",
  "Dynamics",
];

export function getLabel(id: string): LabelDef | undefined {
  return LABELS.find((l) => l.id === id);
}

/** "YYYY-MM-DD" bien formée, date calendaire réelle, année >= 1000. */
export function isValidDueDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1000) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === mo - 1 &&
    dt.getUTCDate() === d
  );
}

/** Date locale -> "YYYY-MM-DD". */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseUTC(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Jours calendaires entre today et dueDate (négatif si dépassé). */
export function daysUntil(dueDate: string, today: string): number {
  return Math.round((parseUTC(dueDate) - parseUTC(today)) / 86_400_000);
}

export function getDueStatus(
  dueDate: string,
  today: string,
  isDone: boolean,
): DueStatus {
  if (isDone) return "normal";
  const days = daysUntil(dueDate, today);
  if (days < 0) return "overdue";
  if (days <= 2) return "soon";
  return "normal";
}

export function dueHint(dueDate: string, today: string): string | null {
  const days = daysUntil(dueDate, today);
  if (days < 0) return "en retard";
  if (days === 0) return "aujourd'hui";
  if (days === 1) return "demain";
  if (days === 2) return "dans 2 j";
  return null;
}

export function formatDueDate(dueDate: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(parseUTC(dueDate)));
}
