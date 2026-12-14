# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Not a web app: a local desktop app. Rust backend, TypeScript frontend built with the Node toolchain. Inferred: Tauri (Rust core + TypeScript UI in a native window, local SQLite storage), because it is the established fit for "Rust backend, TypeScript/Node frontend, not a web app." Frontend framework is undecided. Platform is recorded as `web` because a Tauri UI renders in a web view.

## Users
A single user (the owner, a student) tracking their own internship applications. They have the app open on startup and use it throughout the day: adding postings quickly, moving applications between stages, checking what needs attention, and recording notes after calls and interviews.

## Product Purpose
A personal internship tracker that runs locally and launches at login. It exists so adding, editing, moving and deleting internship records is as fast and low-friction as possible. Success means the user can do any create, read, update or delete action in a few seconds with no friction, and never loses track of a deadline or follow-up.

## Positioning
Single-user, local-first, no account and no cloud. It is a fast native-feeling Rust app built around one person's pipeline, not a generic team or job-board tool.

## Operating Context
Always running in the background from startup, opened many times a day for short sessions. The main view is a visual board: cards moved between pipeline stages. Data lives on the user's machine.

## Capabilities and Constraints
- Tracks per internship: pipeline stage, deadlines and follow-up dates, notes and contacts (recruiter names, interview prep, posting and resume links), and compensation, location and remote status for comparing offers.
- Pipeline stages (working set, still to confirm): Saved, Applied, OA, Interview, Offer, Rejected.
- Primary view: a drag-and-drop board of stage columns. The keyboard is a secondary but still important path for quick add and edit.
- Must start with the OS (autostart at login), run locally, and respond instantly.
- Rust for the backend and TypeScript for the frontend are binding. A web app or hosted service is explicitly ruled out.
- Undecided: frontend framework, exact stage names, data export or backup, and whether comp comparison is its own view.

## Evidence on Hand
No existing code, data or assets. Do not fabricate sample companies as if they were real data.

## Product Principles
1. Speed of CRUD comes first: every create, edit, move and delete should take the fewest possible actions.
2. The board is the home view. It should show what needs attention at a glance, including deadlines and follow-ups.
3. Local and owned: the data stays on the user's machine, and the app never needs a network or an account.
4. Quiet and dependable: it runs all day, so it should stay out of the way and be easy on the eyes.
5. Keep editing fast with keyboard shortcuts alongside the board's drag interactions.

## Accessibility & Inclusion
No specific needs stated. Keyboard operability and sufficient contrast are a baseline for a tool used every day.
