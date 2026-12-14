// Shared contract with src-tauri/src/lib.rs. Field names are snake_case on both sides.
export const STAGES = ["saved", "applied", "assessment", "interview", "offer", "rejected"] as const;
export type Stage = (typeof STAGES)[number];

export interface Application {
  id: number;              // ticket number, shown as #007
  org: string;             // Organization
  role: string;            // Role or program
  kind: string;            // Type: REU, National lab, Industry, free text
  link: string;
  deadline: string | null; // ISO yyyy-mm-dd, null = not posted
  letters: string;
  applied_on: string | null; // ISO yyyy-mm-dd
  stage: Stage;
  next_step: string;
  notes: string;
  position: number;        // order within its stage, ascending
}

/** Everything but id/position; used to create and to import. */
export type Draft = Omit<Application, "id" | "position">;

/** Partial edit; never changes id. Moving between stages goes through move(). */
export type Patch = Partial<Omit<Application, "id" | "position" | "stage">>;

/*
Tauri commands (all return Promise, errors are strings):
  list_applications() -> Application[]                       ordered by stage then position
  create_application(draft: Draft) -> Application            appended to the end of draft.stage
  update_application(id: number, patch: Patch) -> Application
  move_application(id: number, stage: Stage, index: number) -> Application[]   insert at index (clamped) in stage, renumber both stages; returns full list
  delete_application(id: number) -> void
  restore_application(app: Application) -> Application[]     undo of delete: reinsert with same id at app.stage/app.position; returns full list
  import_applications(drafts: Draft[]) -> Application[]      one transaction, appended in order; returns full list
*/
