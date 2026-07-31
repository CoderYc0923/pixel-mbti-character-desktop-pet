export type MbtiId = "intj" | "esfp";
/** Appearance gender for the procedural pet (same MBTI → different look). */
export type PetGender = "male" | "female";
/** Phase-1 sample outfits traced from YYH Image.png. */
export type SampleOutfitId = "yusuke" | "genkai";
export type SpeechFrequency = "rare" | "normal" | "dense";
export type PetState = "idle" | "walk" | "grabbed" | "release";
export type SpeechPriority = 1 | 2 | 3 | 4; // release, grab, scene, chatter
export type DayType = "workday" | "holiday";
export type TimeSlot = "dawn" | "morning" | "afternoon" | "evening" | "night";
export type SceneId =
  | "coding"
  | "browser"
  | "docs"
  | "meeting"
  | "game"
  | "unknown";

export interface SpeechRequest {
  id: string;
  priority: SpeechPriority;
  text: string;
  personality: MbtiId;
  source: "release" | "grab" | "scene" | "chatter";
  durationMs: number;
}
