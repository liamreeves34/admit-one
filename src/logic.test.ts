import { test } from "node:test";
import assert from "node:assert/strict";
import { csvToDrafts, daysBetween, isDuplicate, parseCsv, parseDate, parseJump, relative, strip, urgency } from "./logic.ts";
import type { Application } from "./types.ts";

const app = (p: Partial<Application>): Application => ({
  id: 1, org: "A", role: "R", kind: "", link: "", deadline: null, letters: "", applied_on: null,
  stage: "saved", next_step: "", notes: "", position: 0, ...p,
});

test("parseCsv handles quotes, commas, doubled quotes, CRLF and BOM", () => {
  const rows = parseCsv('﻿a,b\r\n"x, y","say ""hi"""\r\n\r\nlast,\n');
  assert.deepEqual(rows, [["a", "b"], ["x, y", 'say "hi"'], ["last", ""]]);
});

test("parseDate accepts ISO and US dates, rejects impossible ones", () => {
  assert.equal(parseDate("2027-01-15"), "2027-01-15");
  assert.equal(parseDate("12/14/2026"), "2026-12-14");
  assert.equal(parseDate("2027-02-30"), null);
  assert.equal(parseDate("Not posted"), null);
});

test("csvToDrafts maps the user's spreadsheet columns and keeps unfit values in notes", () => {
  const csv = [
    "Organization,Role or program,Type,Link,Deadline,Letters,Date applied,Status,Next step,Notes,Mystery",
    'LLNL,Computing Undergraduate Intern,National lab,https://x,2027-01-15,None listed,,Not started,Submit first,"Mentors select by Feb 5; hybrid, $23-33/hr",',
    "Bask health,Backend Engineering,Industry,https://y,not posted,2 recomendations,12/14/2026,Submitted,,,",
    "RIT,Trustworthy AI REU,REU,https://z,Rolling,,,Waitlisted,,,blue",
    ",,,,,,,,,,",
  ].join("\n");
  const { drafts, unknownColumns } = csvToDrafts(csv);
  assert.equal(drafts.length, 3);
  assert.deepEqual(unknownColumns, ["Mystery"]);
  assert.equal(drafts[0].stage, "saved");
  assert.equal(drafts[0].deadline, "2027-01-15");
  assert.equal(drafts[0].notes, "Mentors select by Feb 5; hybrid, $23-33/hr");
  assert.equal(drafts[1].stage, "applied");
  assert.equal(drafts[1].deadline, null);
  assert.equal(drafts[1].applied_on, "2026-12-14");
  assert.equal(drafts[1].notes, "");
  assert.equal(drafts[2].stage, "saved");
  assert.equal(drafts[2].notes, "Deadline: Rolling\nStatus: Waitlisted\nMystery: blue");
});

test("urgency only counts deadlines you still act on", () => {
  const today = "2026-12-14";
  assert.equal(urgency(app({ deadline: "2026-12-13" }), today), "over");
  assert.equal(urgency(app({ deadline: "2026-12-21" }), today), "soon");
  assert.equal(urgency(app({ deadline: "2026-12-22" }), today), "later");
  assert.equal(urgency(app({ deadline: "2026-12-13", stage: "applied" }), today), "none");
  assert.equal(urgency(app({ deadline: null }), today), "none");
});

test("strip lists overdue and this week first, then tops up to five", () => {
  const today = "2026-12-14";
  const apps = [
    app({ id: 1, deadline: "2027-02-01" }), app({ id: 2, deadline: "2026-12-12" }),
    app({ id: 3, deadline: "2026-12-16" }), app({ id: 4, deadline: "2027-01-15" }),
    app({ id: 5, deadline: "2026-12-10", stage: "rejected" }), app({ id: 6, deadline: null }),
  ];
  const s = strip(apps, today);
  assert.equal(s.dueCount, 2);
  assert.deepEqual(s.items.map((a) => a.id), [2, 3, 4, 1]);
});

test("relative wording and day math cross months", () => {
  assert.equal(daysBetween("2026-12-30", "2027-01-02"), 3);
  assert.equal(relative("2026-12-14", "2026-12-14"), "Due today");
  assert.equal(relative("2026-12-13", "2026-12-14"), "1 day late");
  assert.equal(relative("2027-01-15", "2026-12-14"), "32 days out");
});

test("jump and duplicate detection", () => {
  assert.equal(parseJump("#007"), 7);
  assert.equal(parseJump(" 12 "), 12);
  assert.equal(parseJump("REU 2"), null);
  assert.ok(isDuplicate(app({}) as never, [app({ org: " a ", role: "r" })]));
});

test("two columns for one field: first non-empty wins, the other value is kept in notes", () => {
  const { drafts } = csvToDrafts("Company,Organization,Role,Title\nGoogle,,Research,PhD Program\n,MIT,,\n");
  assert.equal(drafts.length, 2);
  assert.equal(drafts[0].org, "Google");
  assert.equal(drafts[0].role, "Research");
  assert.equal(drafts[0].notes, "Title: PhD Program");
  assert.equal(drafts[1].org, "MIT");
});
