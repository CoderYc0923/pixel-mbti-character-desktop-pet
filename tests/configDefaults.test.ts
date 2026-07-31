import { describe, it, expect } from "vitest";
import { DEFAULT_CONFIG } from "../src/app/config";

describe("DEFAULT_CONFIG", () => {
  it("starts as intj with roam and bubbles on", () => {
    expect(DEFAULT_CONFIG.personality).toBe("intj");
    expect(DEFAULT_CONFIG.gender).toBe("male");
    expect(DEFAULT_CONFIG.roamEnabled).toBe(true);
    expect(DEFAULT_CONFIG.bubblesEnabled).toBe(true);
    expect(DEFAULT_CONFIG.muted).toBe(false);
    expect(DEFAULT_CONFIG.frequency).toBe("normal");
    expect(DEFAULT_CONFIG.visible).toBe(true);
  });
});
