import { describe, it, expect } from "vitest";
import type { DayType, MbtiId, SceneId, TimeSlot } from "../src/app/types";
import { esfpLines } from "../src/speech/lines/esfp";
import { intjLines } from "../src/speech/lines/intj";
import { pickChatter, pickGrab, pickRelease, pickScene } from "../src/speech/lines";

const personalities: MbtiId[] = ["intj", "esfp"];
const dayTypes: DayType[] = ["workday", "holiday"];
const timeSlots: TimeSlot[] = ["dawn", "morning", "afternoon", "evening", "night"];
const requiredScenes: Exclude<SceneId, "unknown">[] = [
  "coding",
  "browser",
  "docs",
  "meeting",
  "game",
];

const tables = { intj: intjLines, esfp: esfpLines } as const;

describe("speech lines coverage", () => {
  for (const id of personalities) {
    describe(id, () => {
      const lines = tables[id];

      for (const dayType of dayTypes) {
        for (const timeSlot of timeSlots) {
          it(`chatter[${dayType}][${timeSlot}] is non-empty`, () => {
            expect(lines.chatter[dayType][timeSlot].length).toBeGreaterThan(0);
          });
        }
      }

      for (const sceneId of requiredScenes) {
        it(`scene[${sceneId}] is non-empty`, () => {
          expect(lines.scene[sceneId].length).toBeGreaterThan(0);
        });
      }

      it("grab has at least 3 lines", () => {
        expect(lines.grab.length).toBeGreaterThanOrEqual(3);
      });

      it("release has at least 3 lines", () => {
        expect(lines.release.length).toBeGreaterThanOrEqual(3);
      });
    });
  }

  it("pickers return a line from required buckets", () => {
    expect(pickChatter("intj", "workday", "morning").length).toBeGreaterThan(0);
    expect(pickChatter("esfp", "holiday", "night").length).toBeGreaterThan(0);
    expect(pickScene("intj", "coding").length).toBeGreaterThan(0);
    expect(pickScene("esfp", "game").length).toBeGreaterThan(0);
    expect(pickGrab("intj").length).toBeGreaterThan(0);
    expect(pickRelease("esfp").length).toBeGreaterThan(0);
  });
});
