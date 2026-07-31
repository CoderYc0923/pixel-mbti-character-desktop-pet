import { describe, expect, it } from "vitest";
import { YYH_FEMALE, YYH_MALE, metricsForGender } from "../src/pet/procedural/yyhMetrics";

describe("yyhMetrics", () => {
  it("locks 1px arms and ~2px legs", () => {
    expect(YYH_MALE.arm.w).toBe(1);
    expect(YYH_FEMALE.arm.w).toBe(1);
    expect(YYH_MALE.leg.w).toBe(2);
    expect(YYH_FEMALE.leg.w).toBe(2);
  });

  it("keeps head at least as wide as torso", () => {
    expect(YYH_MALE.head.w).toBeGreaterThanOrEqual(YYH_MALE.body.w);
    expect(YYH_FEMALE.head.w).toBeGreaterThanOrEqual(YYH_FEMALE.body.w);
  });

  it("stays in the ~20–24 logical-px height band (head+body+leg)", () => {
    for (const m of [YYH_MALE, YYH_FEMALE]) {
      const h = m.head.h + m.body.h + m.leg.h;
      expect(h).toBeGreaterThanOrEqual(18);
      expect(h).toBeLessThanOrEqual(26);
    }
  });

  it("selects metrics by gender", () => {
    expect(metricsForGender("male")).toBe(YYH_MALE);
    expect(metricsForGender("female")).toBe(YYH_FEMALE);
  });
});
