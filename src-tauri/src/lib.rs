mod db;

use db::{Application, Draft, Patch, Stage};
use rusqlite::Connection;
use std::sync::{Mutex, MutexGuard};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, State, WindowEvent};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};

struct Db(Mutex<Connection>);

impl Db {
    fn lock(&self) -> Result<MutexGuard<'_, Connection>, String> {
        self.0.lock().map_err(|_| "database lock poisoned".to_string())
    }
}

fn msg(e: rusqlite::Error) -> String {
    match e {
        rusqlite::Error::QueryReturnedNoRows => "application not found".into(),
        e => e.to_string(),
    }
}

#[tauri::command]
fn list_applications(db: State<Db>) -> Result<Vec<Application>, String> {
    db::list(&*db.lock()?).map_err(msg)
}

#[tauri::command]
fn create_application(db: State<Db>, draft: Draft) -> Result<Application, String> {
    db::create(&*db.lock()?, &draft).map_err(msg)
}

#[tauri::command]
fn update_application(db: State<Db>, id: i64, patch: Patch) -> Result<Application, String> {
    db::update(&*db.lock()?, id, &patch).map_err(msg)
}

#[tauri::command]
fn move_application(db: State<Db>, id: i64, stage: Stage, index: usize) -> Result<Vec<Application>, String> {
    db::move_to(&mut *db.lock()?, id, stage, index).map_err(msg)
}

#[tauri::command]
fn delete_application(db: State<Db>, id: i64) -> Result<(), String> {
    db::delete(&mut *db.lock()?, id).map_err(msg)
}

#[tauri::command]
fn restore_application(db: State<Db>, app: Application) -> Result<Vec<Application>, String> {
    db::restore(&mut *db.lock()?, &app).map_err(msg)
}

#[tauri::command]
fn import_applications(db: State<Db>, drafts: Vec<Draft>) -> Result<Vec<Application>, String> {
    db::import(&mut *db.lock()?, &drafts).map_err(msg)
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Must be first: a second launch (e.g. from the Start menu while it sits in the tray) focuses this one instead.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let conn = Connection::open(dir.join("tracker.db"))?;
            conn.pragma_update(None, "journal_mode", "WAL")?;
            db::init(&conn)?;
            app.manage(Db(Mutex::new(conn)));

            // Release only: a dev build would register target/debug/app.exe to run at login.
            // Enabled once, on first run, so turning it off in Windows settings sticks.
            let marker = dir.join("autostart-configured");
            if !cfg!(debug_assertions) && !marker.exists() {
                match app.autolaunch().enable() {
                    Ok(()) => { let _ = std::fs::write(&marker, b""); }
                    Err(e) => log::warn!("could not enable autostart: {e}"),
                }
            }

            // Window starts hidden (tauri.conf.json) so autostart never flashes it.
            if !std::env::args().any(|a| a == "--minimized") {
                show_main(app.handle());
            }
            if let Some(w) = app.get_webview_window("main") {
                let win = w.clone();
                w.on_window_event(move |e| {
                    if let WindowEvent::CloseRequested { api, .. } = e {
                        api.prevent_close();
                        let _ = win.hide();
                    }
                });
            }

            let open = MenuItem::with_id(app, "open", "Open", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let mut tray = TrayIconBuilder::new()
                .tooltip("Admit One")
                .menu(&Menu::with_items(app, &[&open, &quit])?)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id().as_ref() {
                    "open" => show_main(app),
                    "quit" => {
                        // Fold the WAL into tracker.db so a copied tracker.db is a complete backup.
                        if let Ok(conn) = app.state::<Db>().lock() {
                            let _ = conn.execute_batch("PRAGMA wal_checkpoint(TRUNCATE);");
                        }
                        app.exit(0)
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        show_main(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_applications,
            create_application,
            update_application,
            move_application,
            delete_application,
            restore_application,
            import_applications,
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
