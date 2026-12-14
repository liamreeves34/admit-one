import { api, isTauri } from "./api.ts";
import {
  STAGE_LABEL, csvToDrafts, isDuplicate, isoToday, matches, parseJump, relative, strip, stub, ticketNo, urgency,
} from "./logic.ts";
import { STAGES, type Application, type Patch, type Stage } from "./types.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const els = {
  q: $<HTMLInputElement>("q"), chips: $("chips"), strip: $("strip"), board: $("board"),
  panel: $("panel"), panelBand: $("panel-band"), panelKind: $("panel-kind"), panelNo: $("panel-no"),
  form: $<HTMLFormElement>("form"), stageSelect: $<HTMLSelectElement>("stage-select"), kinds: $("kinds"),
  savedState: $("saved-state"), toast: $("toast"), file: $<HTMLInputElement>("file"),
};

let apps: Application[] = [];
let selected: number | null = null;
let editing: number | null = null;
let query = "";
let kindFilter: string | null = null;
let today = isoToday();
const deleted: Application[] = []; // undo stack
let moveSeq = 0;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const byId = (id: number | null) => apps.find((a) => a.id === id);
const inStage = (stage: Stage) => apps.filter((a) => a.stage === stage).sort((a, b) => a.position - b.position);
const filtered = () => query !== "" || kindFilter !== null;
const visible = (stage: Stage) =>
  inStage(stage).filter((a) => (kindFilter === null || a.kind === kindFilter) && (parseJump(query) !== null || matches(a, query)));

/* ---------- rendering ---------- */

/** Bars encode the ticket number: each digit is 4 bits, wide bar = 1, narrow = 0, framed by guard bars. */
function barcode(id: number): string {
  const bits = String(id).padStart(3, "0").split("").flatMap((d) => [8, 4, 2, 1].map((b) => (Number(d) & b ? 2 : 1)));
  const widths = [1, ...bits, 1];
  let x = 0;
  const rects = widths.map((w) => { const r = `<rect x="${x}" width="${w}" height="14"/>`; x += w + 1; return r; }).join("");
  return `<svg class="bc" viewBox="0 0 ${x - 1} 14" preserveAspectRatio="none" aria-hidden="true">${rects}</svg>`;
}

function ticket(a: Application, opts: { band?: string; line?: string; tag?: string } = {}): string {
  const s = stub(a.deadline);
  const u = urgency(a, today);
  const cls = ["tk", u === "over" || u === "soon" ? u : "", a.deadline ? "" : "tba"].join(" ");
  const tag = opts.tag ?? "li";
  const sel = tag === "li" ? ` role="option" aria-selected="${a.id === selected}" tabindex="${a.id === selected ? 0 : -1}" draggable="true"` : "";
  const label = `${ticketNo(a.id)} ${a.org || "Untitled"}, ${a.role}. ${a.deadline ? `Deadline ${a.deadline}` : "No deadline posted"}`;
  const body = opts.line !== undefined
    ? `<div class="role">${esc(opts.line)}</div>`
    : `<div class="role">${esc(a.role)}</div>
       <dl class="f"><dt>Letters</dt><dd class="${a.letters ? "" : "none"}">${esc(a.letters || "—")}</dd>
       <dt>Next</dt><dd class="${a.next_step ? "" : "none"}">${esc(a.next_step || "—")}</dd></dl>`;
  return `<${tag} class="${cls}" data-id="${a.id}" style="--c:var(--st-${a.stage})" aria-label="${esc(label)}"${sel}>
    <div class="main"><div class="band${opts.band && (u === "over" || u === "soon") ? ` ${u}` : ""}"><span>${esc(opts.band ?? (a.kind || STAGE_LABEL[a.stage]))}</span><span>${ticketNo(a.id)}</span></div>
    <div class="co">${esc(a.org)}</div>${body}</div>
    <div class="stub" aria-hidden="true"><small>${s.top}</small><b>${s.big}</b>${barcode(a.id)}</div></${tag}>`;
}

function renderChips() {
  const counts = new Map<string, number>();
  apps.forEach((a) => a.kind && counts.set(a.kind, (counts.get(a.kind) ?? 0) + 1));
  const kinds = [...counts].sort((a, b) => a[0].localeCompare(b[0])); // stable: positions never jump after an edit
  if (kindFilter !== null && !counts.has(kindFilter)) kindFilter = null;
  const chip = (k: string | null, label: string, n: number) =>
    `<button class="chip" type="button" data-kind="${k === null ? "" : esc(k)}" aria-pressed="${kindFilter === k}">${esc(label)}<span>${n}</span></button>`;
  els.chips.innerHTML = apps.length ? chip(null, "All", apps.length) + kinds.map(([k, n]) => chip(k, k, n)).join("") : "";
  els.kinds.innerHTML = kinds.map(([k]) => `<option value="${esc(k)}"></option>`).join("");
}

function renderStrip() {
  const d = new Date(`${today}T12:00:00`);
  const dateLabel = d.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" });
  if (!apps.length) {
    els.strip.innerHTML = `<div class="strip-label">This week<b class="clear mono">0</b>${dateLabel}</div><p class="strip-empty">Deadlines show up here once you have tickets.</p>`;
    return;
  }
  const { dueCount, items } = strip(apps, today);
  const shown = items.slice(0, 5);
  const more = dueCount > 5 ? ` · +${dueCount - 5} more` : "";
  const note = dueCount === 0 ? "<span>Clear.</span><span>Next up →</span>" : `<span>${dateLabel}</span><span>${more.replace(" · ", "")}</span>`;
  els.strip.innerHTML = `<div class="strip-label">This week<b class="mono ${dueCount ? "" : "clear"}">${dueCount}</b>${note}</div>` +
    (shown.length
      ? shown.map((a) => ticket(a, { tag: "button", band: relative(a.deadline!, today), line: a.next_step || (a.role ? `${a.role} deadline` : "Deadline") })).join("")
      : `<p class="strip-empty">No dated deadlines on the board.</p>`);
}

function renderBoard() {
  if (!apps.length) {
    els.board.innerHTML = `<div class="tk welcome" style="--c:var(--st-saved)"><div class="main">
      <div class="band" aria-hidden="true"></div>
      <div class="co">No tickets yet</div>
      <p>Bring in your applications spreadsheet, or issue your first ticket by hand. Everything stays on this computer.</p>
      <div class="row"><button class="btn primary" type="button" data-act="import">Import CSV</button>
      <button class="btn quiet" type="button" data-act="new">Issue ticket <kbd>N</kbd></button></div></div>
      <div class="stub" aria-hidden="true"><small>${stub(today).top}</small><b>${stub(today).big}</b>${barcode(0)}</div></div>`;
    return;
  }
  els.board.innerHTML = STAGES.map((st) => {
    const total = inStage(st).length;
    const vis = visible(st);
    const n = filtered() ? `${vis.length} of ${total}` : String(total);
    const name = st === "assessment" ? `<abbr title="Online assessment (OA)">Assessment</abbr>` : STAGE_LABEL[st];
    const slot = `<li class="slot" aria-hidden="true">${filtered() && total ? "No matches" : "Drop a ticket here"}</li>`;
    return `<section class="col ${st}" style="--c:var(--st-${st})" aria-labelledby="h-${st}">
      <header class="col-head"><h2 id="h-${st}">${name}</h2><span class="n">${n}</span></header>
      <ol class="list" data-stage="${st}" role="listbox" aria-labelledby="h-${st}">${vis.map((a) => ticket(a)).join("") || slot}</ol></section>`;
  }).join("");
}

function render() {
  renderChips();
  renderStrip();
  renderBoard();
  if (editing !== null && !byId(editing)) closeEditor(false);
}

function focusSelected(scroll = true) {
  const el = els.board.querySelector<HTMLElement>(`.tk[data-id="${selected}"]`);
  if (!el) return;
  el.focus({ preventScroll: true });
  if (scroll) el.scrollIntoView({ block: "nearest" });
}

function select(id: number | null, focus = true) {
  selected = id;
  els.board.querySelectorAll<HTMLElement>(".list .tk").forEach((el) => {
    const on = Number(el.dataset.id) === id;
    el.setAttribute("aria-selected", String(on));
    el.tabIndex = on ? 0 : -1;
  });
  if (focus) focusSelected();
}

/* ---------- data actions (optimistic, rolled back by reloading on failure) ---------- */

function toast(html: string, opts: { error?: boolean; undo?: boolean } = {}) {
  els.toast.innerHTML = `<span>${html}</span>${opts.undo ? `<button class="btn quiet" type="button" data-act="undo">Undo <kbd>Ctrl Z</kbd></button>` : ""}`;
  els.toast.classList.toggle("error", !!opts.error);
  els.toast.hidden = false;
  clearTimeout((toast as { t?: number }).t);
  (toast as { t?: number }).t = window.setTimeout(() => (els.toast.hidden = true), opts.error ? 9000 : 6000);
}

async function guard<T>(work: Promise<T>): Promise<T | undefined> {
  try {
    return await work;
  } catch (e) {
    toast(`Couldn't save: ${esc(String(e))}. The board was reloaded.`, { error: true });
    apps = await api.list().catch(() => apps);
    render();
    return undefined;
  }
}

async function move(id: number, stage: Stage, index: number) {
  await flushPending();
  const a = byId(id);
  if (!a) return;
  // local mirror of the backend rule: index counts the other tickets in the target stage
  const rest = inStage(stage).filter((x) => x.id !== id);
  const from = a.stage;
  rest.splice(Math.max(0, Math.min(index, rest.length)), 0, a);
  a.stage = stage;
  rest.forEach((x, i) => (x.position = i));
  inStage(from).forEach((x, i) => (x.position = i));
  selected = id;
  render();
  focusSelected();
  if (editing === id) fillEditor(a);
  const seq = ++moveSeq;
  const next = await guard(api.move(id, stage, index));
  if (next && seq === moveSeq) apps = next; // a newer move's optimistic state wins over an older response
}

async function remove(id: number) {
  const a = byId(id);
  if (!a) return;
  cancelPending(id);
  const vis = visible(a.stage);
  const i = vis.findIndex((x) => x.id === id);
  deleted.push({ ...a });
  apps = apps.filter((x) => x.id !== id);
  inStage(a.stage).forEach((x, n) => (x.position = n));
  if (editing === id) closeEditor(false);
  const neighbour = vis[i + 1] ?? vis[i - 1];
  selected = neighbour?.id ?? null;
  render();
  focusSelected();
  toast(`Deleted <b>${ticketNo(a.id)}</b> ${esc(a.org || "Untitled")}`, { undo: true });
  await guard(api.remove(id));
}

async function undo() {
  const a = deleted.pop();
  if (!a) return;
  els.toast.hidden = true;
  await flushPending();
  const next = await guard(api.restore(a));
  if (next) apps = next;
  selected = a.id;
  render();
  focusSelected();
}

async function issue(stage: Stage) {
  const created = await guard(api.create({
    org: "", role: "", kind: kindFilter ?? "", link: "", deadline: null, letters: "", applied_on: null,
    stage, next_step: "", notes: "",
  }));
  if (!created) return;
  apps.push(created);
  query = "";
  els.q.value = "";
  selected = created.id;
  render();
  focusSelected();
  openEditor(created.id);
}

/* ---------- editor panel (autosaves; no save button) ---------- */

const FIELDS = ["org", "role", "kind", "deadline", "applied_on", "letters", "next_step", "link", "notes"] as const;
const field = (name: string) => els.form.elements.namedItem(name) as HTMLInputElement;
els.stageSelect.innerHTML = STAGES.map((s) => `<option value="${s}">${STAGE_LABEL[s]}</option>`).join("");

function fillEditor(a: Application) {
  FIELDS.forEach((f) => { if (document.activeElement !== field(f)) field(f).value = a[f] ?? ""; });
  els.stageSelect.value = a.stage;
  els.panelBand.style.setProperty("--c", `var(--st-${a.stage})`);
  els.panelKind.textContent = a.kind || STAGE_LABEL[a.stage];
  els.panelNo.textContent = ticketNo(a.id);
}

function openEditor(id: number) {
  if (editing !== null && editing !== id) closeEditor(false);
  const a = byId(id);
  if (!a) return;
  editing = id;
  fillEditor(a);
  els.savedState.textContent = "Changes save as you type";
  els.panel.hidden = false;
  field("org").focus();
  if (a.org) field("org").select();
}

function closeEditor(refocus = true) {
  const a = byId(editing);
  els.panel.hidden = true;
  editing = null;
  // a ticket issued and left blank is discarded, not kept as an empty row
  const blank = a && [a.org, a.role, a.link, a.letters, a.next_step, a.notes].every((v) => !v.trim()) && !a.deadline && !a.applied_on;
  if (a && blank) {
    cancelPending(a.id);
    apps = apps.filter((x) => x.id !== a.id);
    selected = null;
    render();
    void guard(api.remove(a.id));
    return;
  }
  if (refocus) focusSelected();
}

/** Debounced saves keyed "id:field"; each entry can be run now (flush) or dropped (cancel). */
const pending = new Map<string, { timer: number; run: () => Promise<void> }>();
function cancelPending(id: number) {
  for (const [k, p] of pending) if (k.startsWith(`${id}:`)) { clearTimeout(p.timer); pending.delete(k); }
}
async function flushPending() {
  const runs = [...pending.values()];
  pending.clear();
  runs.forEach((p) => clearTimeout(p.timer));
  await Promise.all(runs.map((p) => p.run()));
}
els.form.addEventListener("input", (e) => {
  const t = e.target as HTMLInputElement;
  const a = byId(editing);
  if (!a || t.name === "stage" || !FIELDS.includes(t.name as (typeof FIELDS)[number])) return;
  const name = t.name as (typeof FIELDS)[number];
  const value = name === "deadline" || name === "applied_on" ? t.value || null : t.value;
  const id = a.id;
  (a as unknown as Record<string, unknown>)[name] = value;
  els.savedState.textContent = "Saving…";
  const key = `${id}:${name}`;
  clearTimeout(pending.get(key)?.timer);
  const run = async () => {
    pending.delete(key);
    const saved = await guard(api.update(id, { [name]: value } as Patch));
    if (!saved) return;
    // apps may have been replaced by a move/undo response meanwhile: write into whatever object is current
    const cur = byId(id);
    if (cur) (cur as unknown as Record<string, unknown>)[name] = value;
    if (editing === id) els.savedState.innerHTML = `Saved <span class="mono">${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>`;
    renderChips(); renderStrip(); renderBoard(); select(selected, false);
    if (editing !== null && byId(editing)) fillEditor(byId(editing)!);
  };
  pending.set(key, { timer: window.setTimeout(run, 250), run });
});
els.stageSelect.addEventListener("change", () => {
  if (editing !== null) void move(editing, els.stageSelect.value as Stage, Number.MAX_SAFE_INTEGER);
});
els.form.addEventListener("submit", (e) => e.preventDefault());
$("panel-close").addEventListener("click", () => closeEditor());
$("delete").addEventListener("click", () => editing !== null && void remove(editing));
$("open-link").addEventListener("click", () => openLink(field("link").value));

async function openLink(url: string) {
  if (!/^https?:\/\//i.test(url.trim())) return toast("Add a link starting with http:// or https:// first.", { error: true });
  if (isTauri) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url.trim()).catch((e) => toast(`Couldn't open the link: ${esc(String(e))}`, { error: true }));
  } else window.open(url.trim(), "_blank", "noopener");
}

/* ---------- import ---------- */

async function importFile(file: File) {
  await flushPending();
  const bytes = await file.arrayBuffer();
  let text: string;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { text = new TextDecoder("windows-1252").decode(bytes); } // Excel's "CSV (Comma delimited)"
  const { drafts, unknownColumns } = csvToDrafts(text);
  if (!drafts.length) {
    return toast("No rows found. The first row should name columns like Organization, Role or program, Deadline, Status.", { error: true });
  }
  const seen: Pick<Application, "org" | "role">[] = [...apps];
  const fresh = drafts.filter((d) => !isDuplicate(d, seen as Application[]) && seen.push(d) > 0);
  const skipped = drafts.length - fresh.length;
  if (fresh.length) {
    const next = await guard(api.importMany(fresh));
    if (!next) return;
    apps = next;
  }
  render();
  const extra = [skipped ? `skipped ${skipped} already on the board` : "", unknownColumns.length ? `kept ${unknownColumns.map(esc).join(", ")} in notes` : ""]
    .filter(Boolean).join(" · ");
  toast(`Imported <b>${fresh.length}</b> ticket${fresh.length === 1 ? "" : "s"}${extra ? ` · ${extra}` : ""}`);
}
els.file.addEventListener("change", () => {
  const f = els.file.files?.[0];
  els.file.value = "";
  if (f) void importFile(f);
});

/* ---------- pointer ---------- */

document.addEventListener("click", (e) => {
  const t = e.target as HTMLElement;
  const act = t.closest<HTMLElement>("[data-act]")?.dataset.act;
  if (act === "import" || t.closest("#import")) return els.file.click();
  if (act === "new" || t.closest("#new")) return void issue(stageOf(selected) ?? "saved");
  if (act === "undo") return void undo();
  const chip = t.closest<HTMLElement>(".chip");
  if (chip) {
    const k = chip.dataset.kind || null;
    kindFilter = kindFilter === k ? null : k;
    return render();
  }
  const tk = t.closest<HTMLElement>(".tk[data-id]");
  if (tk) {
    const id = Number(tk.dataset.id);
    if (tk.closest(".strip")) { reveal(id); return openEditor(id); }
    select(id);
    if (editing !== null) openEditor(id);
  }
});
els.board.addEventListener("dblclick", (e) => {
  const tk = (e.target as HTMLElement).closest<HTMLElement>(".tk[data-id]");
  if (tk) openEditor(Number(tk.dataset.id));
});

const stageOf = (id: number | null) => byId(id)?.stage;

/** Make a ticket visible even if filters hide it, then select it. */
function reveal(id: number) {
  const a = byId(id);
  if (!a) return toast(`There is no ticket ${ticketNo(id)}.`, { error: true });
  if (!visible(a.stage).some((x) => x.id === id)) { query = ""; els.q.value = ""; kindFilter = null; render(); }
  select(id);
}

/* drag and drop: HTML5 DnD (Tauri's own file-drop handler is disabled in tauri.conf.json so this works on Windows) */
let dragId: number | null = null;
let dropTarget: { stage: Stage; index: number } | null = null;

function clearDrop() {
  els.board.querySelectorAll(".drop-before").forEach((el) => el.classList.remove("drop-before"));
  els.board.querySelectorAll(".drop-end, .over-col").forEach((el) => el.classList.remove("drop-end", "over-col"));
}

els.board.addEventListener("dragstart", (e) => {
  const tk = (e.target as HTMLElement).closest<HTMLElement>(".tk[data-id]");
  if (!tk || !e.dataTransfer) return;
  dragId = Number(tk.dataset.id);
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", ticketNo(dragId));
  requestAnimationFrame(() => tk.classList.add("dragging"));
});
els.board.addEventListener("dragover", (e) => {
  const list = (e.target as HTMLElement).closest<HTMLElement>(".list");
  if (dragId === null || !list) return;
  e.preventDefault();
  clearDrop();
  const stage = list.dataset.stage as Stage;
  const items = [...list.querySelectorAll<HTMLElement>(".tk[data-id]")].filter((el) => Number(el.dataset.id) !== dragId);
  const before = items.find((el) => { const r = el.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
  const others = inStage(stage).filter((x) => x.id !== dragId);
  const index = before ? others.findIndex((x) => x.id === Number(before.dataset.id)) : others.length;
  if (before) before.classList.add("drop-before");
  else if (items.length) list.classList.add("drop-end");
  else list.classList.add("over-col");
  dropTarget = { stage, index };
});
els.board.addEventListener("dragleave", (e) => {
  if (!els.board.contains(e.relatedTarget as Node)) { clearDrop(); dropTarget = null; }
});
els.board.addEventListener("drop", (e) => {
  e.preventDefault();
  if (dragId !== null && dropTarget) void move(dragId, dropTarget.stage, dropTarget.index);
});
els.board.addEventListener("dragend", () => {
  clearDrop();
  els.board.querySelector(".dragging")?.classList.remove("dragging");
  dragId = null;
  dropTarget = null;
});

// a file dragged in from Explorer must never navigate the window; a .csv imports
document.addEventListener("dragover", (e) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault(); });
document.addEventListener("drop", (e) => {
  const f = e.dataTransfer?.files[0];
  if (!f) return;
  e.preventDefault();
  if (/\.csv$/i.test(f.name)) void importFile(f);
  else toast("Only .csv files can be imported.", { error: true });
});

/* ---------- keyboard ---------- */

els.q.addEventListener("input", () => { query = els.q.value; renderBoard(); select(selected, false); });
els.q.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const n = parseJump(els.q.value);
    if (n !== null) { e.preventDefault(); els.q.value = ""; query = ""; render(); reveal(n); }
    else { const first = STAGES.flatMap(visible)[0]; if (first) select(first.id); }
  } else if (e.key === "Escape") {
    e.stopPropagation();
    els.q.value = ""; query = ""; renderBoard(); els.q.blur(); focusSelected(false);
  }
});

function step(dx: number, dy: number) {
  const cols = STAGES.map(visible);
  const cur = byId(selected);
  if (!cur || !cols.flat().some((a) => a.id === cur.id)) {
    const first = cols.flat()[0];
    return first && select(first.id);
  }
  let c = STAGES.indexOf(cur.stage);
  let r = cols[c].findIndex((a) => a.id === cur.id);
  if (dy) r = Math.max(0, Math.min(cols[c].length - 1, r + dy));
  if (dx) {
    let nc = c + dx;
    while (nc >= 0 && nc < STAGES.length && !cols[nc].length) nc += dx;
    if (nc < 0 || nc >= STAGES.length) return;
    c = nc;
    r = Math.min(r, cols[c].length - 1);
  }
  select(cols[c][r].id);
}

document.addEventListener("keydown", (e) => {
  const t = e.target as HTMLElement;
  const typing = t.matches("input, textarea, select");
  if (e.key === "Escape") {
    if (editing !== null) { e.preventDefault(); return closeEditor(); }
    if (!typing && (query || kindFilter !== null)) { query = ""; els.q.value = ""; kindFilter = null; return render(); }
    return;
  }
  if (typing || e.altKey || e.metaKey) return;
  if ((e.key === "Enter" || e.key === " ") && t.closest("button, a")) return;
  if (e.ctrlKey) {
    if (e.key.toLowerCase() === "z") { e.preventDefault(); void undo(); }
    return;
  }
  const sel = byId(selected);
  const cur = sel && visible(sel.stage).some((x) => x.id === sel.id) ? sel : undefined; // never act on a ticket the filter hides
  const repeatable = e.key.startsWith("Arrow") && !e.shiftKey;
  if (e.repeat && !repeatable) return;
  switch (e.key) {
    case "/": e.preventDefault(); els.q.focus(); els.q.select(); return;
    case "n": case "N": e.preventDefault(); return void issue(cur?.stage ?? "saved");
    case "ArrowLeft": case "ArrowRight": case "ArrowUp": case "ArrowDown": {
      e.preventDefault();
      const dx = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      const dy = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
      if (!e.shiftKey || !cur) return step(dx, dy);
      if (dx) {
        const to = STAGES[STAGES.indexOf(cur.stage) + dx];
        return to ? void move(cur.id, to, 0) : undefined;
      }
      // reorder among visible neighbours, mapped onto the full stage order
      const vis = visible(cur.stage);
      const nb = vis[vis.findIndex((a) => a.id === cur.id) + dy];
      if (!nb) return;
      const others = inStage(cur.stage).filter((x) => x.id !== cur.id);
      const at = others.findIndex((x) => x.id === nb.id);
      return void move(cur.id, cur.stage, dy > 0 ? at + 1 : at);
    }
    case "Enter": case "e": case "E":
      if (cur) { e.preventDefault(); openEditor(cur.id); }
      return;
    case "Delete": case "Backspace":
      if (cur) { e.preventDefault(); void remove(cur.id); }
      return;
  }
  const n = Number(e.key);
  if (cur && n >= 1 && n <= STAGES.length && STAGES[n - 1] !== cur.stage) void move(cur.id, STAGES[n - 1], 0);
});

/* the app runs all day: roll "today" over at midnight */
setInterval(() => {
  const now = isoToday();
  if (now !== today) { today = now; renderStrip(); renderBoard(); select(selected, false); }
}, 60_000);

apps = await api.list().catch((e) => {
  toast(`Couldn't open your tickets: ${esc(String(e))}`, { error: true });
  return [];
});
render();
