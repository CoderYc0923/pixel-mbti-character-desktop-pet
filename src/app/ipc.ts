import { invoke } from "@tauri-apps/api/core";
import type { AppConfig } from "./config";

/** Typed wrappers around Tauri invoke for config commands. */
export function invokeLoadConfig(): Promise<AppConfig> {
  return invoke<AppConfig>("load_config");
}

export function invokeSaveConfig(cfg: AppConfig): Promise<void> {
  return invoke("save_config", { cfg });
}

/** Foreground OS window title (Rust `get_active_window_title`). */
export function invokeGetActiveWindowTitle(): Promise<string> {
  return invoke<string>("get_active_window_title");
}
