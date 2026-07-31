//! System tray menu: personality, mute, bubbles, roam, frequency, show/hide, quit.

use crate::commands::config::{load_config, save_config, AppConfig};
use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, Runtime,
};

const EVENT_CONFIG_UPDATED: &str = "pet-config-updated";

fn pet_window<R: Runtime>(app: &AppHandle<R>) -> Option<tauri::WebviewWindow<R>> {
    app.get_webview_window("pet")
}

fn apply_visibility<R: Runtime>(app: &AppHandle<R>, visible: bool) {
    if let Some(win) = pet_window(app) {
        if visible {
            let _ = win.show();
            let _ = win.set_focus();
        } else {
            let _ = win.hide();
        }
    }
}

fn persist_and_emit<R: Runtime>(app: &AppHandle<R>, cfg: &AppConfig) {
    let _ = save_config(app.clone(), cfg.clone());
    let _ = app.emit(EVENT_CONFIG_UPDATED, cfg);
}

/// Build tray icon + menu and wire menu events.
pub fn setup_tray(app: &tauri::App) -> tauri::Result<()> {
    let handle = app.handle().clone();
    let cfg = load_config(handle.clone()).unwrap_or_default();

    let intj = CheckMenuItem::with_id(
        app,
        "personality_intj",
        "INTJ",
        true,
        cfg.personality == "intj",
        None::<&str>,
    )?;
    let esfp = CheckMenuItem::with_id(
        app,
        "personality_esfp",
        "ESFP",
        true,
        cfg.personality == "esfp",
        None::<&str>,
    )?;
    let personality_menu = Submenu::with_id_and_items(
        app,
        "personality",
        "Personality",
        true,
        &[&intj, &esfp],
    )?;

    let mute = CheckMenuItem::with_id(app, "mute", "Mute", true, cfg.muted, None::<&str>)?;
    let bubbles = CheckMenuItem::with_id(
        app,
        "bubbles",
        "Bubbles",
        true,
        cfg.bubbles_enabled,
        None::<&str>,
    )?;
    let roam = CheckMenuItem::with_id(
        app,
        "roam",
        "Roam",
        true,
        cfg.roam_enabled,
        None::<&str>,
    )?;

    let freq_rare = CheckMenuItem::with_id(
        app,
        "freq_rare",
        "Rare",
        true,
        cfg.frequency == "rare",
        None::<&str>,
    )?;
    let freq_normal = CheckMenuItem::with_id(
        app,
        "freq_normal",
        "Normal",
        true,
        cfg.frequency == "normal",
        None::<&str>,
    )?;
    let freq_dense = CheckMenuItem::with_id(
        app,
        "freq_dense",
        "Dense",
        true,
        cfg.frequency == "dense",
        None::<&str>,
    )?;
    let frequency_menu = Submenu::with_id_and_items(
        app,
        "frequency",
        "Frequency",
        true,
        &[&freq_rare, &freq_normal, &freq_dense],
    )?;

    let show_hide = MenuItem::with_id(
        app,
        "toggle_visible",
        if cfg.visible { "Hide" } else { "Show" },
        true,
        None::<&str>,
    )?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;

    let menu = Menu::with_items(
        app,
        &[
            &personality_menu,
            &mute,
            &bubbles,
            &roam,
            &frequency_menu,
            &sep,
            &show_hide,
            &quit,
        ],
    )?;

    let intj_h = intj.clone();
    let esfp_h = esfp.clone();
    let mute_h = mute.clone();
    let bubbles_h = bubbles.clone();
    let roam_h = roam.clone();
    let freq_rare_h = freq_rare.clone();
    let freq_normal_h = freq_normal.clone();
    let freq_dense_h = freq_dense.clone();
    let show_hide_h = show_hide.clone();

    let icon = app
        .default_window_icon()
        .cloned()
        .expect("default window icon required for tray");

    TrayIconBuilder::with_id("main-tray")
        .icon(icon)
        .menu(&menu)
        .show_menu_on_left_click(true)
        .tooltip("MBTI Pet")
        .on_menu_event(move |app, event| {
            let mut cfg = load_config(app.clone()).unwrap_or_default();
            match event.id().as_ref() {
                "personality_intj" => {
                    cfg.personality = "intj".into();
                    let _ = intj_h.set_checked(true);
                    let _ = esfp_h.set_checked(false);
                    persist_and_emit(app, &cfg);
                }
                "personality_esfp" => {
                    cfg.personality = "esfp".into();
                    let _ = intj_h.set_checked(false);
                    let _ = esfp_h.set_checked(true);
                    persist_and_emit(app, &cfg);
                }
                "mute" => {
                    cfg.muted = !cfg.muted;
                    let _ = mute_h.set_checked(cfg.muted);
                    persist_and_emit(app, &cfg);
                }
                "bubbles" => {
                    cfg.bubbles_enabled = !cfg.bubbles_enabled;
                    let _ = bubbles_h.set_checked(cfg.bubbles_enabled);
                    persist_and_emit(app, &cfg);
                }
                "roam" => {
                    cfg.roam_enabled = !cfg.roam_enabled;
                    let _ = roam_h.set_checked(cfg.roam_enabled);
                    persist_and_emit(app, &cfg);
                }
                "freq_rare" => {
                    cfg.frequency = "rare".into();
                    let _ = freq_rare_h.set_checked(true);
                    let _ = freq_normal_h.set_checked(false);
                    let _ = freq_dense_h.set_checked(false);
                    persist_and_emit(app, &cfg);
                }
                "freq_normal" => {
                    cfg.frequency = "normal".into();
                    let _ = freq_rare_h.set_checked(false);
                    let _ = freq_normal_h.set_checked(true);
                    let _ = freq_dense_h.set_checked(false);
                    persist_and_emit(app, &cfg);
                }
                "freq_dense" => {
                    cfg.frequency = "dense".into();
                    let _ = freq_rare_h.set_checked(false);
                    let _ = freq_normal_h.set_checked(false);
                    let _ = freq_dense_h.set_checked(true);
                    persist_and_emit(app, &cfg);
                }
                "toggle_visible" => {
                    cfg.visible = !cfg.visible;
                    let _ = show_hide_h.set_text(if cfg.visible { "Hide" } else { "Show" });
                    apply_visibility(app, cfg.visible);
                    persist_and_emit(app, &cfg);
                }
                "quit" => {
                    app.exit(0);
                }
                _ => {}
            }
        })
        .build(app)?;

    if !cfg.visible {
        apply_visibility(&handle, false);
    }

    Ok(())
}
