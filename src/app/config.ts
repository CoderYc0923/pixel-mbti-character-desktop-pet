import type { MbtiId, SpeechFrequency } from "./types";

export interface AppConfig {
  personality: MbtiId;
  muted: boolean;
  bubblesEnabled: boolean;
  roamEnabled: boolean;
  frequency: SpeechFrequency;
  visible: boolean;
}

export const DEFAULT_CONFIG: AppConfig = {
  personality: "intj",
  muted: false,
  bubblesEnabled: true,
  roamEnabled: true,
  frequency: "normal",
  visible: true,
};

export async function loadConfig(): Promise<AppConfig> {
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    return await invoke<AppConfig>("load_config");
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export async function saveConfig(cfg: AppConfig): Promise<void> {
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("save_config", { cfg });
  } catch {
    // browser/dev without tauri: no-op
  }
}
