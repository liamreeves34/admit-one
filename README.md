# Admit One

A local-first internship application tracker. Every application is a ticket on a board, moving through **Saved → Applied → Assessment → Interview → Offer → Rejected**. Deadlines that are due within a week are shown in a strip at the top.

It is a native desktop app for **Windows** and **Linux**, including Arch and [Omarchy](https://omarchy.org). It is built with [Tauri](https://tauri.app): a Rust backend with SQLite and a TypeScript interface. It does not need a browser, an account, or an internet connection. Your data stays in a single file on your computer.

![Admit One board](docs/screenshot.png)
<sub>Screenshot uses the fictional data in [`docs/sample-applications.csv`](docs/sample-applications.csv).</sub>

## Features

- **Ticket board.** Each ticket shows its type, a ticket number (`#007`), the organization and role, the letter writers, the next step, and a stub with the deadline (or *TBA* when none is posted).
- **This-week strip.** It lists what is due in the next 7 days (peach) and what is overdue (red). When nothing is due it says *Clear* and shows the next deadlines instead.
- **Fast keyboard editing.** You can move, edit, delete and undo without touching the mouse (see [shortcuts](#keyboard-shortcuts)). Dragging tickets with the mouse works too.
- **Spreadsheet import.** Drop in a CSV export of your tracking spreadsheet. A value that doesn't fit a field is kept in Notes, never thrown away.
- **Runs in the background.** It starts at login. Closing the window sends it to the system tray, and opening it again brings back the same window.

---

## Download and install

Installers are on the [**Releases**](../../releases) page. Pick the file for your system.

| System | File to download |
|---|---|
| Windows 10 / 11 | the file ending in `_x64-setup.exe` |
| Arch Linux / Omarchy | build the package from source (below), or use the `.AppImage` |
| Debian / Ubuntu / Pop!_OS | the file ending in `.deb` |
| Fedora / openSUSE | the file ending in `.rpm` |
| Any other Linux | the file ending in `.AppImage` |

### Windows

1. Download the `…_x64-setup.exe` file and run it. It installs for your user only, so it doesn't need administrator rights.
2. Windows SmartScreen may say *"Windows protected your PC"*. This happens because the installer isn't code-signed. Click **More info → Run anyway**.
3. Open **Admit One** from the Start menu.

To uninstall, go to **Settings → Apps → Installed apps → Admit One → Uninstall**. Your data file is kept unless you tick **Delete the application data** in the uninstaller; see [where your data lives](#where-your-data-lives).

### Arch Linux and Omarchy (recommended: build the package)

This builds a normal pacman package from the source code, so pacman can update and remove it like any other package.

```bash
# 1. Tools and libraries the build needs
sudo pacman -S --needed base-devel git rust nodejs npm webkit2gtk-4.1 gtk3 libayatana-appindicator

# 2. Get the code
git clone https://github.com/liamreeves34/admit-one.git
cd admit-one

# 3. Build and install the package (the first build takes a few minutes)
cd packaging/arch
makepkg -si
```

Then open **Admit One** from your app launcher. On Omarchy, press <kbd>Super</kbd> + <kbd>Space</kbd> and type *Admit One*. You can also run `admit-one` in a terminal.

To update later:

```bash
cd admit-one && git pull && cd packaging/arch && makepkg -si
```

To uninstall:

```bash
sudo pacman -R admit-one
```

### Arch Linux and Omarchy (alternative: AppImage)

```bash
sudo pacman -S --needed fuse2            # AppImages need FUSE 2
chmod +x ./*.AppImage                    # in the folder you downloaded it to
./*.AppImage
```

### Debian, Ubuntu and derivatives

```bash
sudo apt install ./*.deb          # run in the folder you downloaded it to
```

### Fedora and openSUSE

```bash
sudo dnf install ./*.rpm      # Fedora
sudo zypper install ./*.rpm   # openSUSE
```

---

## First run: import your spreadsheet

On first launch the board is empty and offers **Import CSV**. In Google Sheets choose **File → Download → Comma-separated values**; in Excel choose **Save As → CSV**. Then pick the file, or drag it onto the window. Importing again later skips any row whose organization and role are already on the board.

The first row of the file must name the columns. These names are recognised (case doesn't matter, and every column is optional, but rows with neither an organization nor a role are skipped):

| Field | Column names accepted |
|---|---|
| Organization | `Organization`, `Organisation`, `Company`, `Org` |
| Role | `Role or program`, `Role`, `Position`, `Program`, `Title` |
| Type | `Type`, `Kind`, `Category` (for example REU, Industry, National lab) |
| Deadline | `Deadline`, `Due`, `Due date`. Use `2027-01-15` or `1/15/2027`; `Not posted` leaves it empty |
| Letters | `Letters`, `Recommenders`, `References` |
| Date applied | `Date applied`, `Applied`, `Applied on` |
| Stage | `Status`, `Stage` (see below) |
| Next step | `Next step`, `Next` |
| Link | `Link`, `URL`, `Posting` |
| Notes | `Notes`, `Note` |

How the **Status** column maps to stages:

| Status in your file | Stage on the board |
|---|---|
| empty, `Not started`, `Saved`, `To apply`, `Todo`, `Planned` | Saved |
| `Submitted`, `Applied` | Applied |
| `OA`, `Assessment`, `Online assessment`, `Coding test`, `Test` | Assessment |
| anything starting with `Interview` | Interview |
| anything starting with `Offer` | Offer |
| `Rejected`, `Declined`, `Withdrawn`, `Closed` | Rejected |

Anything else lands in **Saved**, with the original value kept in Notes, for example `Status: Waitlisted`. Unknown columns and deadlines that aren't dates (like `Rolling`) are kept in Notes too. You can try importing with [`docs/sample-applications.csv`](docs/sample-applications.csv).

**Assessment** means an *online assessment (OA)*: the timed coding test many companies send after you apply.

---

## Using it

Click a ticket to select it. Double-click it, or press <kbd>Enter</kbd>, to open the editor on the right. Changes save as you type; there's no save button. A new ticket that you leave completely empty is discarded when you close the editor.

### Keyboard shortcuts

| Keys | Action |
|---|---|
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> | Move the selection |
| <kbd>Shift</kbd> + <kbd>←</kbd> / <kbd>→</kbd> | Move the ticket to the previous or next stage |
| <kbd>Shift</kbd> + <kbd>↑</kbd> / <kbd>↓</kbd> | Reorder the ticket within its stage |
| <kbd>1</kbd> … <kbd>6</kbd> | Send the ticket to Saved, Applied, Assessment, Interview, Offer or Rejected |
| <kbd>Enter</kbd> or <kbd>E</kbd> | Edit the ticket |
| <kbd>Delete</kbd> / <kbd>Backspace</kbd> | Delete the ticket |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> | Undo a delete (press again to undo more) |
| <kbd>N</kbd> | Create a new ticket |
| <kbd>/</kbd> | Search. Typing a ticket number like `#7` and pressing <kbd>Enter</kbd> jumps to that ticket |
| <kbd>Esc</kbd> | Close the editor, or clear the search and filters |

The chips in the title bar (*All*, *REU*, *Industry*…) filter the board by type.

---

## Running in the background and starting at login

Admit One is meant to stay running all day.

- **Closing the window hides it; it keeps running.** Opening Admit One again from the Start menu or your launcher brings the same window back.
- **Quitting:** choose **Quit** from the tray icon's menu. On Linux you can also run `pkill admit-one`.
- **Starting at login:** the installed app turns this on the first time it runs. It starts hidden, so nothing pops up when you log in.

**Windows.** The tray icon is in the notification area; you may need to click **^** to see it. To turn off starting at login, go to **Settings → Apps → Startup → Admit One**.

**Linux.** Starting at login uses a standard autostart entry in `~/.config/autostart/`. To turn it off, delete the Admit One entry there.

**Omarchy and Hyprland notes:**

- **Starting at login.** Omarchy's session normally launches the `~/.config/autostart/` entry by itself. If Admit One doesn't start at login on your setup, add this line to `~/.config/hypr/autostart.conf`:
  ```
  exec-once = uwsm app -- admit-one --minimized
  ```
- **The tray is collapsed by default.** The Admit One icon may sit inside the expandable tray group in the top bar. You don't need it: launch Admit One again (<kbd>Super</kbd> + <kbd>Space</kbd>) and the window comes back.
- **Closing a window with <kbd>Super</kbd> + <kbd>W</kbd>** hides Admit One just like the close button does.

---

## Where your data lives

Everything is in one SQLite file:

| System | Location |
|---|---|
| Windows | `%APPDATA%\com.admitone.tracker\tracker.db` |
| Linux | `~/.local/share/com.admitone.tracker/tracker.db` |

**To back up:** quit the app, then copy the `tracker.db` file, together with `tracker.db-wal` and `tracker.db-shm` if they are there (recent changes can still be in `tracker.db-wal`).

**To move to another computer:** install Admit One there, quit it, delete its `tracker.db`, `tracker.db-wal` and `tracker.db-shm`, and put your copied files in their place. The file works on both Windows and Linux.

Uninstalling the app doesn't delete this file. The one exception is the Windows uninstaller's **Delete the application data** box, which is off by default.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| The window is blank or white on Linux | Admit One already turns off the WebKit renderer that most often causes this. If it still happens, run `GDK_BACKEND=x11 admit-one`. |
| `error while loading shared libraries` on Linux | Install the runtime libraries. Arch: `sudo pacman -S webkit2gtk-4.1 gtk3 libayatana-appindicator`. Debian/Ubuntu: `sudo apt install libwebkit2gtk-4.1-0 libayatana-appindicator3-1`. |
| The AppImage won't start | Install FUSE 2 (`sudo pacman -S fuse2` on Arch), and make sure the file is executable (`chmod +x`). |
| There's no tray icon on Linux | Your bar needs a tray module, such as Waybar's `tray`. The app works fine without one; just launch it again to show the window. |
| Windows search opens an `index.html` file in a browser | You probably have the source code checked out. Pick the result marked **App**; the `dist/index.html` file is only a build output. |
| "Couldn't save" message | The board reloads from the database, so nothing is lost. If it keeps happening, check that the folder in [Where your data lives](#where-your-data-lives) is writable. |

---

## Building from source

**What you need on every system:** [Node.js](https://nodejs.org) 22.12 or newer, and [Rust](https://rustup.rs) (stable).

**Extra steps per system:**
- **Windows:** Microsoft C++ Build Tools (the "Desktop development with C++" workload). WebView2 comes with Windows 11.
- **Arch:** `sudo pacman -S --needed base-devel webkit2gtk-4.1 gtk3 libayatana-appindicator`
- **Debian/Ubuntu:** `sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf build-essential`

Build commands:

```bash
npm ci
npm run tauri dev       # run the app with hot reload
npm test                # frontend tests (date rules, CSV import)
cargo test --manifest-path src-tauri/Cargo.toml   # backend tests (database)
npx tauri build         # installers in src-tauri/target/release/bundle/
```

On Windows, `npx tauri build` makes the NSIS installer. On Linux it makes an AppImage, a `.deb` and an `.rpm`.

### Publishing a release

Pushing a version tag builds the installers for Windows and Linux on GitHub Actions and attaches them to a **draft** release:

```bash
git tag v0.1.0
git push origin v0.1.0
```

Then open **Releases** on GitHub, review the draft, and click **Publish**. To ship a new version, first raise `version` in `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and `package.json` (and `pkgver` in `packaging/arch/PKGBUILD`), run `npm install` so `package-lock.json` matches, then tag it.

### Project layout

```
src/                 TypeScript UI (vanilla, no framework), CSV import, date rules
src-tauri/src/       Rust: SQLite storage (db.rs), commands, tray, autostart (lib.rs)
packaging/arch/      PKGBUILD for Arch / Omarchy
packaging/linux/     .desktop launcher entry
.github/workflows/   CI tests and release builds
DESIGN.md            Design system (Catppuccin Mocha palette, ticket component)
```

## License

No license has been chosen yet. Until one is added, all rights are reserved.
