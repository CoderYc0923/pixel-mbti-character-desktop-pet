//! System tray menu (Chinese): personality, gender, mute, bubbles, roam, frequency, show/hide, quit.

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

/// Build tray icon + Chinese menu and wire menu events.
pub fn setup_tray(app: &tauri::App) -> tauri::Result<()> {
    let handle = app.handle().clone();
    let cfg = load_config(handle.clone()).unwrap_or_default();

    let intj = CheckMenuItem::with_id(
        app,
        "personality_intj",
        "INTJ 战略家",
        true,
        cfg.personality == "intj",
        None::<&str>,
    )?;
    let esfp = CheckMenuItem::with_id(
        app,
        "personality_esfp",
        "ESFP 表演者",
        true,
        cfg.personality == "esfp",
        None::<&str>,
    )?;
    let personality_menu = Submenu::with_id_and_items(
        app,
        "personality",
        "切换人格",
        true,
        &[&intj, &esfp],
    )?;

    let gender_male = CheckMenuItem::with_id(
        app,
        "gender_male",
        "男",
        true,
        cfg.gender == "male",
        None::<&str>,
    )?;
    let gender_female = CheckMenuItem::with_id(
        app,
        "gender_female",
        "女",
        true,
        cfg.gender == "female",
        None::<&str>,
    )?;
    let gender_menu = Submenu::with_id_and_items(
        app,
        "gender",
        "性别",
        true,
        &[&gender_male, &gender_female],
    )?;

    let mute = CheckMenuItem::with_id(app, "mute", "静音", true, cfg.muted, None::<&str>)?;
    let bubbles = CheckMenuItem::with_id(
        app,
        "bubbles",
        "显示气泡",
        true,
        cfg.bubbles_enabled,
        None::<&str>,
    )?;
    let roam = CheckMenuItem::with_id(
        app,
        "roam",
        "自由走动",
        true,
        cfg.roam_enabled,
        None::<&str>,
    )?;

    let freq_rare = CheckMenuItem::with_id(
        app,
        "freq_rare",
        "稀少",
        true,
        cfg.frequency == "rare",
        None::<&str>,
    )?;
    let freq_normal = CheckMenuItem::with_id(
        app,
        "freq_normal",
        "正常",
        true,
        cfg.frequency == "normal",
        None::<&str>,
    )?;
    let freq_dense = CheckMenuItem::with_id(
        app,
        "freq_dense",
        "频繁",
        true,
        cfg.frequency == "dense",
        None::<&str>,
    )?;
    let frequency_menu = Submenu::with_id_and_items(
        app,
        "frequency",
        "发言频率",
        true,
        &[&freq_rare, &freq_normal, &freq_dense],
    )?;

    let show_hide = MenuItem::with_id(
        app,
        "toggle_visible",
        if cfg.visible {
            "隐藏桌宠"
        } else {
            "显示桌宠"
        },
        true,
        None::<&str>,
    )?;
    let quit = MenuItem::with_id(app, "quit", "退出", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;

    let menu = Menu::with_items(
        app,
        &[
            &personality_menu,
            &gender_menu,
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
    let gender_male_h = gender_male.clone();
    let gender_female_h = gender_female.clone();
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
        .tooltip("MBTI 桌宠")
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
                "gender_male" => {
                    cfg.gender = "male".into();
                    let _ = gender_male_h.set_checked(true);
                    let _ = gender_female_h.set_checked(false);
                    persist_and_emit(app, &cfg);
                }
                "gender_female" => {
                    cfg.gender = "female".into();
                    let _ = gender_male_h.set_checked(false);
                    let _ = gender_female_h.set_checked(true);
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
                    let _ = show_hide_h.set_text(if cfg.visible {
                        "隐藏桌宠"
                    } else {
                        "显示桌宠"
                    });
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
