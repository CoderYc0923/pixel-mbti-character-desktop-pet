import type { MbtiId, PetGender, SpeechFrequency } from "./types";

export interface AppConfig {
  personality: MbtiId;
  /** Same personality uses different sprites per gender. */
  gender: PetGender;
  muted: boolean;
  bubblesEnabled: boolean;
  roamEnabled: boolean;
  frequency: SpeechFrequency;
  visible: boolean;
}

export const DEFAULT_CONFIG: AppConfig = {
  personality: "intj",
  gender: "male",
  muted: false,
  bubblesEnabled: true,
  roamEnabled: true,
  frequency: "normal",
  visible: true,
};

const VALID_PERSONALITIES = new Set<MbtiId>(["intj", "esfp"]);
const VALID_GENDERS = new Set<PetGender>(["male", "female"]);
const VALID_FREQUENCIES = new Set<SpeechFrequency>(["rare", "normal", "dense"]);

function isValidPersonality(value: unknown): value is MbtiId {
  return typeof value === "string" && VALID_PERSONALITIES.has(value as MbtiId);
}

function isValidGender(value: unknown): value is PetGender {
  return typeof value === "string" && VALID_GENDERS.has(value as PetGender);
}

function isValidFrequency(value: unknown): value is SpeechFrequency {
  return typeof value === "string" && VALID_FREQUENCIES.has(value as SpeechFrequency);
}

/** Normalize loaded config: invalid personality/gender/frequency fall back to defaults. */
export function sanitizeConfig(raw: Partial<AppConfig>): AppConfig {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    personality: isValidPersonality(raw.personality)
      ? raw.personality
      : DEFAULT_CONFIG.personality,
    gender: isValidGender(raw.gender) ? raw.gender : DEFAULT_CONFIG.gender,
    frequency: isValidFrequency(raw.frequency)
      ? raw.frequency
      : DEFAULT_CONFIG.frequency,
  };
}

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

export async function loadConfig(): Promise<AppConfig> {
  let invoke: typeof import("@tauri-apps/api/core").invoke;
  try {
    ({ invoke } = await import("@tauri-apps/api/core"));
  } catch {
    return { ...DEFAULT_CONFIG };
  }

  try {
    const raw = await invoke<Partial<AppConfig>>("load_config");
    return sanitizeConfig(raw ?? {});
  } catch (err) {
    if (isTauriRuntime()) {
      console.error("loadConfig: invoke failed, using defaults", err);
    }
    return { ...DEFAULT_CONFIG };
  }
}

export async function saveConfig(cfg: AppConfig): Promise<boolean> {
  let invoke: typeof import("@tauri-apps/api/core").invoke;
  try {
    ({ invoke } = await import("@tauri-apps/api/core"));
  } catch {
    return true;
  }

  try {
    await invoke("save_config", { cfg: sanitizeConfig(cfg) });
    return true;
  } catch (err) {
    if (isTauriRuntime()) {
      console.error("saveConfig: invoke failed", err);
    }
    return false;
  }
}
