import type { Application, Draft, Stage } from "./types.ts";

export const STAGE_LABEL: Record<Stage, string> = {
  saved: "Saved",
  applied: "Applied",
  assessment: "Assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

/** Stages where a deadline is something you still have to act on. */
const ACTION_STAGES: ReadonlySet<Stage> = new Set(["saved", "assessment", "interview", "offer"]);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Local calendar date as yyyy-mm-dd (not UTC, so late evenings stay "today"). */
export function isoToday(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function daysBetween(fromIso: string, toIso: string): number {
  const ms = Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export type Urgency = "over" | "soon" | "later" | "none";

export function urgency(app: Application, today: string): Urgency {
  if (!app.deadline || !ACTION_STAGES.has(app.stage)) return "none";
  const d = daysBetween(today, app.deadline);
  return d < 0 ? "over" : d <= 7 ? "soon" : "later";
}

export function stub(deadline: string | null): { top: string; big: string } {
  if (!deadline) return { top: "Date", big: "TBA" };
  const [, m, d] = deadline.split("-");
  return { top: MONTHS[Number(m) - 1] ?? "", big: d };
}

export function relative(deadline: string, today: string): string {
  const d = daysBetween(today, deadline);
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  if (d < 0) return `${-d} day${d === -1 ? "" : "s"} late`;
  return `${d} days out`;
}

/** The strip: everything due within a week (overdue first), topped up with the next dated tickets to 5. */
export function strip(apps: Application[], today: string): { dueCount: number; items: Application[] } {
  const dated = apps
    .filter((a) => a.deadline && ACTION_STAGES.has(a.stage))
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!) || a.id - b.id);
  const due = dated.filter((a) => daysBetween(today, a.deadline!) <= 7);
  const later = dated.filter((a) => daysBetween(today, a.deadline!) > 7);
  return { dueCount: due.length, items: [...due, ...later].slice(0, Math.max(5, due.length)) };
}

export function ticketNo(id: number): string {
  return `#${String(id).padStart(3, "0")}`;
}

/** "#7", "#007" or "7" jumps; anything else is a text filter. */
export function parseJump(q: string): number | null {
  const m = /^#?\s*(\d{1,6})$/.exec(q.trim());
  return m ? Number(m[1]) : null;
}

export function matches(app: Application, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [app.org, app.role, app.kind, app.letters, app.next_step, app.notes].some((f) =>
    f.toLowerCase().includes(needle),
  );
}

/* ---------- CSV import ---------- */

/** RFC 4180-ish: quoted fields, doubled quotes, CRLF/LF, trailing newline. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

const HEADER_ALIASES: Record<string, keyof Draft> = {
  organization: "org", organisation: "org", company: "org", org: "org",
  "role or program": "role", role: "role", position: "role", program: "role", title: "role",
  type: "kind", kind: "kind", category: "kind",
  link: "link", url: "link", posting: "link",
  deadline: "deadline", due: "deadline", "due date": "deadline",
  letters: "letters", recommenders: "letters", references: "letters",
  "date applied": "applied_on", applied: "applied_on", "applied on": "applied_on",
  status: "stage", stage: "stage",
  "next step": "next_step", next: "next_step",
  notes: "notes", note: "notes",
};

const STATUS_MAP: [RegExp, Stage][] = [
  [/^(not started|saved|to apply|todo|planned|)$/, "saved"],
  [/^(submitted|applied)$/, "applied"],
  [/^(oa|assessment|online assessment|coding test|test)$/, "assessment"],
  [/^interview/, "interview"],
  [/^offer/, "offer"],
  [/^(rejected|declined|withdrawn|closed)$/, "rejected"],
];

/** yyyy-mm-dd or m/d/yyyy → ISO; anything else → null. */
export function parseDate(s: string): string | null {
  const t = s.trim();
  let y: number, m: number, d: number;
  let r = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (r) [y, m, d] = [Number(r[1]), Number(r[2]), Number(r[3])];
  else if ((r = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) [m, d, y] = [Number(r[1]), Number(r[2]), Number(r[3])];
  else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export interface ImportResult { drafts: Draft[]; unknownColumns: string[] }

/** Map spreadsheet rows to drafts. Values that don't fit a field are kept in notes, never dropped. */
export function csvToDrafts(text: string): ImportResult {
  const [header, ...body] = parseCsv(text);
  if (!header) return { drafts: [], unknownColumns: [] };
  const cols = header.map((h) => HEADER_ALIASES[h.trim().toLowerCase()]);
  const unknownColumns = header.filter((_, i) => !cols[i]).map((h) => h.trim()).filter(Boolean);
  const drafts: Draft[] = [];
  for (const cells of body) {
    const raw: Partial<Record<keyof Draft, string>> = {};
    const extra: string[] = [];
    // first non-empty column wins a field; any other value for it is kept in notes
    cells.forEach((v, i) => {
      const k = cols[i];
      const val = v.trim();
      if (!k || !val) return;
      if (raw[k] === undefined) raw[k] = val;
      else extra.push(`${header[i].trim()}: ${val}`);
    });
    if (!raw.org && !raw.role) continue;
    const deadline = raw.deadline ? parseDate(raw.deadline) : null;
    if (raw.deadline && !deadline && !/^not posted$/i.test(raw.deadline)) extra.push(`Deadline: ${raw.deadline}`);
    const applied_on = raw.applied_on ? parseDate(raw.applied_on) : null;
    if (raw.applied_on && !applied_on) extra.push(`Applied: ${raw.applied_on}`);
    const status = (raw.stage ?? "").toLowerCase();
    const stage = STATUS_MAP.find(([re]) => re.test(status))?.[1];
    if (!stage) extra.push(`Status: ${raw.stage}`);
    cells.forEach((v, i) => { if (!cols[i] && v.trim()) extra.push(`${header[i].trim()}: ${v.trim()}`); });
    drafts.push({
      org: raw.org ?? "", role: raw.role ?? "", kind: raw.kind ?? "", link: raw.link ?? "",
      deadline, letters: raw.letters ?? "", applied_on, stage: stage ?? "saved",
      next_step: raw.next_step ?? "", notes: [raw.notes ?? "", ...extra].filter(Boolean).join("\n"),
    });
  }
  return { drafts, unknownColumns };
}

/** Same organization + role already on the board. */
export function isDuplicate(d: Draft, apps: Application[]): boolean {
  const key = (o: string, r: string) => `${o.trim().toLowerCase()}\u0000${r.trim().toLowerCase()}`;
  return apps.some((a) => key(a.org, a.role) === key(d.org, d.role));
}
