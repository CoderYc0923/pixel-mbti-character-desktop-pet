import { describe, expect, it } from "vitest";
import {
  getFrameFallbackUrls,
  resolveFrameUrl,
} from "../src/pet/resolveFrameUrl";

describe("resolveFrameUrl", () => {
  it("returns the requested frame path", () => {
    expect(resolveFrameUrl("intj", "walk", 3)).toBe(
      "/characters/intj/walk_03.png",
    );
  });

  it("walk fallbacks: walk_N → idle_00 → portrait", () => {
    expect(getFrameFallbackUrls("intj", "walk", 0)).toEqual([
      "/characters/intj/walk_00.png",
      "/characters/intj/idle_00.png",
      "/characters/intj/portrait.png",
    ]);
    expect(getFrameFallbackUrls("esfp", "walk", 5)).toEqual([
      "/characters/esfp/walk_05.png",
      "/characters/esfp/idle_00.png",
      "/characters/esfp/portrait.png",
    ]);
  });

  it("idle fallbacks: idle_00 → portrait (no duplicate idle)", () => {
    expect(getFrameFallbackUrls("intj", "idle", 0)).toEqual([
      "/characters/intj/idle_00.png",
      "/characters/intj/portrait.png",
    ]);
  });

  it("grab fallbacks: grab_N → idle_00 → portrait", () => {
    expect(getFrameFallbackUrls("intj", "grab", 2)).toEqual([
      "/characters/intj/grab_02.png",
      "/characters/intj/idle_00.png",
      "/characters/intj/portrait.png",
    ]);
  });
});
