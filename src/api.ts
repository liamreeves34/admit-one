import { invoke } from "@tauri-apps/api/core";
import type { Application, Draft, Patch, Stage } from "./types.ts";

export interface Api {
  list(): Promise<Application[]>;
  create(draft: Draft): Promise<Application>;
  update(id: number, patch: Patch): Promise<Application>;
  move(id: number, stage: Stage, index: number): Promise<Application[]>;
  remove(id: number): Promise<void>;
  restore(app: Application): Promise<Application[]>;
  importMany(drafts: Draft[]): Promise<Application[]>;
}

const tauriApi: Api = {
  list: () => invoke("list_applications"),
  create: (draft) => invoke("create_application", { draft }),
  update: (id, patch) => invoke("update_application", { id, patch }),
  move: (id, stage, index) => invoke("move_application", { id, stage, index }),
  remove: (id) => invoke("delete_application", { id }),
  restore: (app) => invoke("restore_application", { app }),
  importMany: (drafts) => invoke("import_applications", { drafts }),
};

// shortcut: browser-only stand-in so the UI runs under plain `vite` for previews; the app itself uses SQLite via Tauri.
function memoryApi(): Api {
  const KEY = "admit-one-preview";
  let apps: Application[] = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  const save = () => localStorage.setItem(KEY, JSON.stringify(apps));
  const renumber = (stage: Stage) =>
    apps.filter((a) => a.stage === stage).sort((a, b) => a.position - b.position).forEach((a, i) => (a.position = i));
  const sorted = () => structuredClone(apps).sort((a, b) => a.stage.localeCompare(b.stage) || a.position - b.position);
  const nextId = () => apps.reduce((m, a) => Math.max(m, a.id), 0) + 1;
  const find = (id: number) => {
    const a = apps.find((x) => x.id === id);
    if (!a) throw new Error(`Ticket #${id} not found`);
    return a;
  };
  const append = (d: Draft): Application => {
    const a = { ...d, id: nextId(), position: apps.filter((x) => x.stage === d.stage).length };
    apps.push(a);
    return a;
  };
  return {
    async list() { return sorted(); },
    async create(d) { const a = append(d); save(); return { ...a }; },
    async update(id, patch) { Object.assign(find(id), patch); save(); return { ...find(id) }; },
    async move(id, stage, index) {
      const a = find(id);
      const from = a.stage;
      const rest = apps.filter((x) => x.stage === stage && x.id !== id).sort((x, y) => x.position - y.position);
      rest.splice(Math.max(0, Math.min(index, rest.length)), 0, a);
      a.stage = stage;
      rest.forEach((x, i) => (x.position = i));
      renumber(from);
      save();
      return sorted();
    },
    async remove(id) { const a = find(id); apps = apps.filter((x) => x.id !== id); renumber(a.stage); save(); },
    async restore(app) {
      apps.filter((x) => x.stage === app.stage && x.position >= app.position).forEach((x) => x.position++);
      apps.push({ ...app });
      renumber(app.stage);
      save();
      return sorted();
    },
    async importMany(drafts) { drafts.forEach(append); save(); return sorted(); },
  };
}

export const isTauri = "__TAURI_INTERNALS__" in window;
export const api: Api = isTauri ? tauriApi : memoryApi();
