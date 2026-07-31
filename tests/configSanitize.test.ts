import { describe, it, expect } from "vitest";
import { DEFAULT_CONFIG, sanitizeConfig } from "../src/app/config";

describe("sanitizeConfig", () => {
  it("keeps valid personality, gender and frequency", () => {
    const result = sanitizeConfig({
      personality: "esfp",
      gender: "female",
      frequency: "dense",
      muted: true,
    });
    expect(result.personality).toBe("esfp");
    expect(result.gender).toBe("female");
    expect(result.frequency).toBe("dense");
    expect(result.muted).toBe(true);
  });

  it("falls back to defaults for invalid personality, gender and frequency", () => {
    const result = sanitizeConfig({
      personality: "enfp" as "intj",
      gender: "other" as "male",
      frequency: "often" as "normal",
    });
    expect(result.personality).toBe(DEFAULT_CONFIG.personality);
    expect(result.gender).toBe(DEFAULT_CONFIG.gender);
    expect(result.frequency).toBe(DEFAULT_CONFIG.frequency);
  });

  it("fills missing fields from DEFAULT_CONFIG", () => {
    const result = sanitizeConfig({});
    expect(result).toEqual(DEFAULT_CONFIG);
  });
});
