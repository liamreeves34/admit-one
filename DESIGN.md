---
name: Admit One
description: A local internship tracker where every application is a ticket you hold.
colors:
  crust: "#11111b"
  mantle: "#181825"
  base: "#1e1e2e"
  surface0: "#313244"
  surface1: "#45475a"
  surface2: "#585b70"
  overlay1: "#7f849c"
  subtext0: "#a6adc8"
  subtext1: "#bac2de"
  text: "#cdd6f4"
  lavender: "#b4befe"
  blue: "#89b4fa"
  teal: "#94e2d5"
  mauve: "#cba6f7"
  green: "#a6e3a1"
  maroon: "#eba0ac"
  peach: "#fab387"
  red: "#f38ba8"
typography:
  display:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  headline:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.02em"
  title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.02em"
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.35
  body-sm:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
  band:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "0.1em"
  label:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "16px"
    letterSpacing: "0.08em"
  wordmark:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 700
    letterSpacing: "0.14em"
rounded:
  kbd: "3px"
  icon: "4px"
  input: "5px"
  ticket: "6px"
  toast: "8px"
  pill: "14px"
spacing:
  xs: "4px"
  sm: "6px"
  md: "8px"
  ticket-inset: "9px"
  lg: "10px"
  xl: "14px"
  panel: "16px"
  gutter: "20px"
components:
  button-primary:
    backgroundColor: "{colors.mauve}"
    textColor: "{colors.crust}"
    rounded: "{rounded.ticket}"
    padding: "0 12px"
    height: "32px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.subtext1}"
    rounded: "{rounded.ticket}"
    padding: "0 12px"
    height: "32px"
  button-quiet-hover:
    textColor: "{colors.text}"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.red}"
    rounded: "{rounded.ticket}"
    padding: "0 12px"
    height: "32px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.subtext1}"
    rounded: "{rounded.pill}"
    padding: "0 11px"
    height: "28px"
  chip-active:
    backgroundColor: "{colors.surface0}"
    textColor: "{colors.text}"
  search:
    backgroundColor: "{colors.base}"
    textColor: "{colors.subtext0}"
    rounded: "{rounded.ticket}"
    height: "32px"
    width: "320px"
  ticket:
    backgroundColor: "{colors.surface0}"
    textColor: "{colors.text}"
    rounded: "{rounded.ticket}"
  ticket-band:
    textColor: "{colors.crust}"
    typography: "{typography.band}"
    padding: "3px 9px"
  ticket-stub:
    textColor: "{colors.text}"
    typography: "{typography.display}"
    width: "56px"
  input:
    backgroundColor: "{colors.base}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "7px 9px"
  drop-slot:
    textColor: "{colors.subtext0}"
    typography: "{typography.label}"
    rounded: "{rounded.ticket}"
    height: "96px"
  toast:
    backgroundColor: "{colors.surface0}"
    textColor: "{colors.text}"
    rounded: "{rounded.toast}"
    padding: "10px 10px 10px 16px"
  editor-panel:
    backgroundColor: "{colors.mantle}"
    textColor: "{colors.text}"
    width: "420px"
---

# Design System: Admit One

## Overview
**Creative North Star: "A Stack of Admissions"**

Every application is a ticket you hold: a stage-coloured band carrying its type and #number, an uppercase organization name, and a perforated stub on the right with the deadline set large in mono and a barcode drawn from the ticket number. The board reads as a stack of real admissions in Catppuccin Mocha's dark, low-glare palette, which suits an app that stays open all day.

The ticket is data, not costume. Every part of it carries something: the band's hue is the stage, the stub is the deadline, and its colour turns peach or red when the deadline is close or past. The system rejects the category default of grey rounded kanban cards with one blue accent, and rejects ornament or airline jargon with no data behind it.

Moves and edits snap into place: no transitions, no easing.

**Key Characteristics:**
- Catppuccin Mocha, tonal layers from crust (chrome) to surface0 (tickets).
- One fixed hue per stage, everywhere: band, column rule, editor band.
- Geist for the interface; Geist Mono with tabular figures for every date, count and #number.
- The ticket: 6px radius, two punched notches over a dashed perforation, barcoded stub.
- Instant state changes, no motion.

## Colors
Catppuccin Mocha, pinned by the user: tonal dark neutrals, with pastel accents that each have one job.

### Primary
- **Mauve** (#cba6f7): The interactive colour. Primary button fill, focus outline (2px, 2px offset), selected ticket ring, active chip border, focused-input border, drop indicators, caret, and text selection (at 32% alpha). Also the Interview stage hue (see the Fixed Stage Rule).

### Stage hues
- **Lavender** (#b4befe): Saved. Also the editor band's fallback.
- **Blue** (#89b4fa): Applied.
- **Teal** (#94e2d5): Assessment (OA).
- **Mauve** (#cba6f7): Interview.
- **Green** (#a6e3a1): Offer. Also the strip's count when nothing is due this week.
- **Maroon** (#eba0ac): Rejected. The column's tickets also drop to 62% opacity, with the organization name struck through.

### Urgency
- **Peach** (#fab387): A deadline within 7 days. Used for the stub ink, the strip's band, and the strip's count.
- **Red** (#f38ba8): An overdue deadline, the danger button's text and hover border, and the error toast's border.

### Neutral
- **Crust** (#11111b): The title bar and the key-hint footer. Also the ink on every coloured band and on the primary button.
- **Mantle** (#181825): The this-week strip and the editor panel.
- **Base** (#1e1e2e): The board ground. Also the fill for inputs and the search field.
- **Surface0** (#313244): The ticket body, the toast, and the active chip. Also the hairline dividers (1px) and the empty-slot dashes.
- **Surface1** (#45475a): Borders on quiet buttons, chips, inputs and the toast. Also the scrollbar thumb.
- **Surface2** (#585b70): Chip hover border.
- **Overlay1** (#7f849c): Input placeholders.
- **Subtext0** (#a6adc8): Mono labels, counts, the barcode (at 60%), empty values, and secondary chrome.
- **Subtext1** (#bac2de): Role lines, quiet-button text, chip text, and welcome copy.
- **Text** (#cdd6f4): Primary ink.

### Named Rules
**The Mauve Means Click Rule.** Mauve marks only things you can act on: buttons, focus, selection, drop targets. The one exception is the Interview stage hue, which the user pinned.

**The Fixed Stage Rule.** A stage's hue never changes and never appears for anything else: Saved is lavender, Applied blue, Assessment teal, Interview mauve, Offer green, Rejected maroon. It shows on the ticket band, the 2px column rule and the editor band.

**The Urgency Rule.** Peach means due within 7 days, and red means overdue. These two colours are the only way urgency is shown. A deadline that hasn't been posted shows a TBA stub in subtext0 at 15px, so no deadline is ever missing from a ticket.

## Typography
**Interface Font:** Geist (system-ui, sans-serif), variable from 100 to 900, self-hosted, with `font-display: block`.
**Mono Font:** Geist Mono (ui-monospace, monospace), always set with tabular figures. It carries every date, count, #number, label and band. It is the ticket's printed type.

### Hierarchy
- **Display** (Geist Mono 700, 19px, line-height 1): The stub's big date or day. Scales with the ticket: 26px in the strip, 34px on the welcome ticket, 17px in board columns under 1300px. The strip's count is 30px, in peach or green.
- **Headline** (Geist 700, 22px, uppercase): Used only for the welcome ticket's title.
- **Title** (Geist 700, 13.5px, line-height 1.15, 0.02em tracking, uppercase): The organization name. Clamped to 2 lines (1 in the strip).
- **Body** (Geist 400, 13px, line-height 1.35): The base size, and the role line in subtext1 (clamped to 3 lines). Also the size for inputs.
- **Body-sm** (Geist 400, 12px, line-height 16px): Field values on the ticket (Letters, Next) and the save state.
- **Band** (Geist Mono 700, 11px, 0.1em tracking, uppercase): The type and #number on the ticket band. Column heads and the panel band use 0.14em tracking.
- **Label** (Geist Mono 500, 11px, 0.08 to 0.1em tracking, uppercase, subtext0): Field labels on tickets and in the form, the stub's month, chip counts, and the drop slot's text.
- **Wordmark** (Geist Mono 700, 14px, 0.14em): ADMIT/ONE, with the slash in subtext0.

**The Printed Numbers Rule.** Every date, count and ticket number is set in Geist Mono with tabular figures. Ticket numbers are zero-padded to three digits (#007).

## Layout
A fixed four-row desktop shell: a 52px title bar, the this-week strip (auto height, at least 104px), the board (fills the rest), and a 30px key-hint footer. The body doesn't scroll; each column scrolls on its own.

- **Board:** six equal columns (`repeat(6, minmax(0,1fr))`) with a 14px gap and a 20px side gutter. List gap 10px.
- **Column head:** mono caps name, count pushed right, and a 2px rule in the stage hue (8px below the text, 10px above the list).
- **Strip:** a 108px label column, then tickets at `flex: 1 1 0` up to 280px wide, gap 12px. Below 1300px it shows at most 4 tickets.
- **Editor panel:** fixed to the right, 420px wide, between the title bar and the footer. The form is a two-column grid with a 14px by 12px gap.
- **Spacing rhythm:** 4, 6, 8, 10, 14, 16 and 20px. The ticket's inner inset is 9px.
- **Breakpoints:** 1300px (smaller stubs and fewer strip tickets). A container query at 170px stacks the ticket's labels above their values. The minimum target is 1100 by 640.

## Elevation & Depth
Depth comes from tonal layering: crust, then mantle, then base, then surface0. Shadows are used only for overlays and for selection.

**Shadow Vocabulary:**
- **Panel cast** (`-12px 0 32px rgb(0 0 0 / .35)`): The editor panel lying over the board.
- **Toast lift** (`0 8px 24px rgb(0 0 0 / .4)`): The floating undo or status toast.
- **Selection ring** (`0 0 0 2px var(--mauve)`): A selected or focused ticket. Used instead of an outline so it follows the radius.
- **Drop line** (`0 -6px 0 -4px var(--mauve)`): Marks the insertion point above a ticket while dragging.

**The Flat Ticket Rule.** Tickets never cast a shadow. They sit on the board as printed stock. Hover only lightens the body, and dragging fades it to 35% opacity.

## Shapes
Soft, small radii: 3px for kbd, 4px for icon buttons, 5px for inputs, 6px for tickets, buttons, search and slots, 8px for the toast, and 14px pill chips. The ticket's punched notches are 14px circles in the colour of whatever the ticket sits on (`--hole`), centred on the stub's 2px dashed perforation. Only the band's top-left corner is rounded, to match the ticket. Empty stages show a 2px dashed slot. Icons are inline SVG strokes: 14px, 1.6 stroke weight, round caps and joins.

## Components
### Ticket (signature)
*A held admission: band, face, perforation, stub.*
A flex row on surface0 with a 6px radius. **Band:** the stage hue (`--c`) with crust ink, mono 700 11px caps, the type on the left and the #number on the right. In the strip the band shows "N days out", turning peach or red when urgent. **Face:** the organization (Title), the role (Body in subtext1), then a mono-labelled `dl` with Letters and Next (empty values show "—" in subtext0). **Stub:** 56px wide (48px under 1300px, 88px in the strip, 120px on the welcome ticket), behind a 2px dashed perforation in the hole colour. It shows the month label, the big date (or TBA), and a barcode at the foot that encodes the ticket number's digits in 4 bits each. States: hover lightens the body toward surface1 (board), selected or focused with a 2px mauve ring, dragging at 35% opacity, rejected at 62% with the name struck through, and soon or over turning the stub ink peach or red.

### Buttons
*Compact and labelled, with an icon and an optional kbd hint.* 32px high, 0 12px padding, 6px radius, 8px gap.
- **Primary:** mauve fill with crust text, weight 600. Hover lightens the mauve.
- **Quiet:** a 1px surface1 border with subtext1 text, weight 500. Hover turns the border mauve and the text to text.
- **Danger:** a 1px surface1 border with red text. Hover turns the border red.
- **Icon:** 28px square, 4px radius. Hover adds a crust tint at 15%.

### Chips
Type filters: 28px pills with a 1px surface1 border, subtext1 text, and a mono count in subtext0. Hover: surface2 border. Pressed (`aria-pressed`): surface0 fill, mauve border, text ink.

### Search
320px by 32px on base, with a 1px surface0 border and a 6px radius. It holds a search icon, the input, and a `/` kbd hint. When focused, the border turns mauve. Typing `#007` jumps to that ticket.

### Inputs (editor form)
Mono uppercase labels in subtext0 above each field. Fields sit on base, with a 1px surface1 border, a 5px radius, 7px by 9px padding, and 13px Geist. Date inputs use mono with tabular figures. The organization field is set in uppercase 700, matching the ticket face. Focus turns the border mauve with no outline. Placeholders use overlay1.

### Editor panel
Mantle, 420px wide. A 36px band in the stage hue carries the type, the #number and a close icon. The form scrolls. The footer holds the save state and the danger button. It is a ticket's back side.

### Column and drop slot
The column head is described under Layout. The empty slot is 96px with a 2px dashed surface0 border and the label "Drop a ticket here" (or "No matches"). While dragging over the column, the border turns mauve.

### Toast
Centred 46px above the bottom, on surface0, with a 1px surface1 border, an 8px radius and the toast lift shadow. It can carry an Undo quiet button. For an error, the border turns red.

## Do's and Don'ts
### Do:
- **Do** give every stage exactly its fixed hue on its band, column rule and editor band.
- **Do** set every date, count and #number in Geist Mono with tabular figures. Zero-pad ticket numbers to three digits.
- **Do** show every deadline on the stub: a date, or TBA in subtext0.
- **Do** use peach only for deadlines within 7 days and red only for overdue (and destructive) states.
- **Do** cut each ticket's notches in its own surface's colour (`--hole`): base on the board, mantle in the strip.
- **Do** change state instantly, with no transitions or easing.

### Don't:
- **Don't** use mauve for anything you can't click, apart from the Interview stage it already owns.
- **Don't** add shadows to tickets. Depth is tonal.
- **Don't** add ticket costume: no airline jargon, seat or gate fields, or decorative barcodes. Every stub element must carry data.
- **Don't** fall back to grey kanban cards with one blue accent.
- **Don't** introduce colours outside Catppuccin Mocha.
