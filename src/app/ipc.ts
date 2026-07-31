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

/** Quit the desktop app (Rust `quit_app`). */
export function invokeQuitApp(): Promise<void> {
  return invoke("quit_app");
}

/** Listen for tray-driven config updates (`pet-config-updated`). */
export async function listenPetConfigUpdated(
  handler: (cfg: AppConfig) => void,
): Promise<() => void> {
  try {
    const { listen } = await import("@tauri-apps/api/event");
    return listen<AppConfig>("pet-config-updated", (event) => {
      handler(event.payload);
    });
  } catch {
    return () => {};
  }
}
