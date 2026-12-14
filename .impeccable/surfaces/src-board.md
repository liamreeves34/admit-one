---
version: 1
slug: "src-board"
primary_target: "src/board"
related_targets: []
---

# Surface brief: Board (home view)

- **Target:** src/board (planned; frontend framework still undecided)
- **Mode:** Operate
- **Audience and job:** The owner, a student, opens the board many times a day for a few seconds at a time. They see what's due next and add, edit, move or delete a record in a few seconds.
- **Proof:** The user's own CSV (Summer 2027 applications tracker): 12 rows, mostly REUs, plus 2 national labs and 1 industry role. 11 are Not started and 1 is Submitted. Four deadlines are "Not posted". Recommenders are a recurring field. Organization names run up to 39 characters, and Next or Notes up to about 50. Volume peaks at 30–100. Sketches use this data, kept local and never shipped.
- **Reference sketches:** `.impeccable/mocks/decision/r2-assigned.html` (the card the user locked) and `.impeccable/mocks/decision/r3-assigned.html` (the same direction on the user's data, the stronger composition reference).
- **Constraints:** Tauri (Rust core, TypeScript UI), local SQLite, launches at login, instant response. Fully operable from the keyboard alongside drag. Readable at 1440px with six columns, so the Letters and Next fields never truncate a recommender's name.

## Direction contract

**THESIS:** Every application is a ticket you hold: a stage band, a ticket number, and a perforated, barcoded deadline stub. The board reads as a stack of real admissions. It refuses the category default of grey rounded kanban cards with a single blue accent, and refuses ticket costume (fake airline jargon, ornament with no data behind it).

**OWN-WORLD:** Catppuccin Mocha, as pinned by the user: crust for the title bar, mantle for the strip, base for the board, surface0 for tickets, and text and subtext for ink. Each stage owns one fixed hue everywhere: Saved lavender, Applied blue, OA teal, Interview mauve, Offer green, Rejected maroon. Mauve marks only things you can click. Peach means due within 7 days and red means overdue. Geist is the interface face. Geist Mono, with tabular figures, sets every date, count and #number. The ticket has a 6px radius and two punched notches over a dashed perforation, and the stub carries a barcode. Moves and edits snap into place with no easing.

**STORY:** You open the app and read the This-week strip first. You find a ticket by type chip, by search, or by typing #007. You drag it, or press a key, to move it to the next stage. You press N to issue a new ticket, or open a ticket to edit its link, letters, next step and notes. Nothing gets lost: every deadline is either a dated stub or a TBA stub.

**FIRST VIEWPORT:** A 50px crust title bar holds the ADMIT/ONE wordmark, then a "Search or jump to #007" field (shortcut /), type chips (All, REU, National lab, Industry), and the mauve "+ Issue ticket N" button on the right. Below it, the This-week strip: a label with the count, or "0 · clear, next up →", followed by five wide tickets showing "N days out", organization, what's due, and a big stub date. Below that, six equal stage columns, each headed in mono caps with a count and a 2px rule in the stage hue, holding tickets that each column scrolls on its own. An empty stage shows a dashed "Drop a ticket here" slot.

**FORM:** Ticket stubs, made more ticket-like at the user's request. It was candidate 4 of 7 on the re-roll-1 grounded list (seed:ecb4cfedbd1632b7). The palette is pinned by the user: "I want a dark themed catppuccin mocha colored tracker". The user's steer: "I like the ticket Idea", then "More ticket-like".

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Decisions (confirmed by the user, 2026-12-14)
- Stages: Saved, Applied, OA, Interview, Offer, Rejected. On CSV import, "Not started" becomes Saved and "Submitted" becomes Applied. The user didn't know what "OA" meant, so the column label must spell it out (for example "Assessment", with "OA" as a short form). Confirm the final label before building.
- First run offers "Import CSV" using the user's spreadsheet columns. It is also reachable from the title bar.
- Letters and Next stack on their own lines, so nothing is truncated and tickets grow taller.
- Location is dropped from the ticket face. Link, Date applied and Notes live in the detail view.
- The build waits until the user has installed the Rust toolchain.
