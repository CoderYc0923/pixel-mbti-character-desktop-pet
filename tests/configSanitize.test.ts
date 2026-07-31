import { describe, it, expect } from "vitest";
import { DEFAULT_CONFIG, sanitizeConfig } from "../src/app/config";

describe("sanitizeConfig", () => {
  it("keeps valid personality and frequency", () => {
    const result = sanitizeConfig({
      personality: "esfp",
      frequency: "dense",
      muted: true,
    });
    expect(result.personality).toBe("esfp");
    expect(result.frequency).toBe("dense");
    expect(result.muted).toBe(true);
  });

  it("falls back to defaults for invalid personality and frequency", () => {
    const result = sanitizeConfig({
      personality: "enfp" as "intj",
      frequency: "often" as "normal",
    });
    expect(result.personality).toBe(DEFAULT_CONFIG.personality);
    expect(result.frequency).toBe(DEFAULT_CONFIG.frequency);
  });

  it("fills missing fields from DEFAULT_CONFIG", () => {
    const result = sanitizeConfig({});
    expect(result).toEqual(DEFAULT_CONFIG);
  });
});
