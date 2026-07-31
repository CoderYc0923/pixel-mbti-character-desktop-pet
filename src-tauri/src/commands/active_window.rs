use active_win_pos_rs::get_active_window;

/// Return the OS foreground window title (title string only).
#[tauri::command]
pub fn get_active_window_title() -> Result<String, String> {
    match get_active_window() {
        Ok(win) => Ok(win.title),
        Err(()) => Err("failed to get active window title".into()),
    }
}
