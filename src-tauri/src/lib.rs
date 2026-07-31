mod commands;
mod tray;

use commands::active_window::get_active_window_title;
use commands::config::{load_config, save_config};
use tauri::Manager;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn quit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            tray::setup_tray(app)?;
            // Honor persisted visibility before first paint when possible.
            if let Ok(cfg) = load_config(app.handle().clone()) {
                if !cfg.visible {
                    if let Some(win) = app.get_webview_window("pet") {
                        let _ = win.hide();
                    }
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            load_config,
            save_config,
            get_active_window_title,
            quit_app
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
