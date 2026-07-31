use serde::{Deserialize, Serialize};
use std::fs;
use tauri::path::BaseDirectory;
use tauri::{AppHandle, Manager, Runtime};

const VALID_PERSONALITIES: &[&str] = &["intj", "esfp"];
const VALID_GENDERS: &[&str] = &["male", "female"];
const VALID_FREQUENCIES: &[&str] = &["rare", "normal", "dense"];

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub personality: String,
    #[serde(default = "default_gender")]
    pub gender: String,
    pub muted: bool,
    pub bubbles_enabled: bool,
    pub roam_enabled: bool,
    pub frequency: String,
    pub visible: bool,
}

fn default_gender() -> String {
    "male".into()
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            personality: "intj".into(),
            gender: "male".into(),
            muted: false,
            bubbles_enabled: true,
            roam_enabled: true,
            frequency: "normal".into(),
            visible: true,
        }
    }
}

impl AppConfig {
    fn sanitize(mut self) -> Self {
        if !VALID_PERSONALITIES.contains(&self.personality.as_str()) {
            self.personality = Self::default().personality;
        }
        if !VALID_GENDERS.contains(&self.gender.as_str()) {
            self.gender = Self::default().gender;
        }
        if !VALID_FREQUENCIES.contains(&self.frequency.as_str()) {
            self.frequency = Self::default().frequency;
        }
        self
    }
}

fn config_path<R: Runtime>(app: &AppHandle<R>) -> Result<std::path::PathBuf, String> {
    app.path()
        .resolve("config.json", BaseDirectory::AppConfig)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn load_config<R: Runtime>(app: AppHandle<R>) -> Result<AppConfig, String> {
    let path = config_path(&app)?;
    if !path.exists() {
        return Ok(AppConfig::default());
    }
    let content = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let config: AppConfig = serde_json::from_str(&content).map_err(|e| e.to_string())?;
    Ok(config.sanitize())
}

#[tauri::command]
pub fn save_config<R: Runtime>(app: AppHandle<R>, cfg: AppConfig) -> Result<(), String> {
    let path = config_path(&app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let sanitized = cfg.sanitize();
    let content = serde_json::to_string_pretty(&sanitized).map_err(|e| e.to_string())?;
    fs::write(&path, content).map_err(|e| e.to_string())
}
