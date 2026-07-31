import type { DayType, MbtiId, SceneId, TimeSlot } from "../../app/types";
import { esfpLines } from "./esfp";
import { intjLines, type LineTable } from "./intj";

const tables: Record<MbtiId, LineTable> = {
  intj: intjLines,
  esfp: esfpLines,
};

function pickOne(lines: string[]): string {
  if (lines.length === 0) return "";
  const i = Math.floor(Math.random() * lines.length);
  return lines[i]!;
}

export function pickChatter(
  personality: MbtiId,
  dayType: DayType,
  timeSlot: TimeSlot,
): string {
  return pickOne(tables[personality].chatter[dayType][timeSlot]);
}

export function pickScene(personality: MbtiId, sceneId: SceneId): string {
  return pickOne(tables[personality].scene[sceneId] ?? []);
}

export function pickGrab(personality: MbtiId): string {
  return pickOne(tables[personality].grab);
}

export function pickRelease(personality: MbtiId): string {
  return pickOne(tables[personality].release);
}

export { intjLines, esfpLines };
export type { LineTable };
