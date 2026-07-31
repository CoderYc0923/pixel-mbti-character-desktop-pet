import { describe, expect, it } from "vitest";
import { getBaseParts } from "../src/pet/procedural/baseParts";
import { resolveAppearance } from "../src/pet/procedural/composeAppearance";
import { getOutfit } from "../src/pet/procedural/outfits";
import { YYH_MALE, YYH_FEMALE } from "../src/pet/procedural/yyhMetrics";

function assertPartSize(part: { w: number; rows: readonly string[] }, w: number, h: number) {
  expect(part.w).toBe(w);
  expect(part.rows).toHaveLength(h);
  for (const row of part.rows) expect(row.length).toBe(w);
}

describe("baseParts", () => {
  it("male head matches YYH_MALE head grid and contains eye pixels", () => {
    const base = getBaseParts("male");
    assertPartSize(base.head!, YYH_MALE.head.w, YYH_MALE.head.h);
    const flat = base.head!.rows.join("");
    expect(flat.includes("8")).toBe(true);
    expect(flat.includes("2")).toBe(false); // no hair in base
    expect(flat.includes("3")).toBe(false); // no outfit in base
  });

  it("male arm is 1px wide with hand block taller than arm shaft alone", () => {
    const arm = getBaseParts("male").arm!;
    expect(arm.w).toBe(1);
    expect(arm.rows.length).toBe(YYH_MALE.arm.h + YYH_MALE.hand.h);
  });

  it("female base uses female head metrics", () => {
    const head = getBaseParts("female").head!;
    assertPartSize(head, YYH_FEMALE.head.w, YYH_FEMALE.head.h);
  });
});

describe("outfits", () => {
  it("yusuke is male-coded and has hair + torso parts", () => {
    const o = getOutfit("yusuke");
    expect(o.gender).toBe("male");
    expect(o.parts.hair).toBeDefined();
    expect(o.parts.torso).toBeDefined();
  });

  it("genkai is female-coded and has hair + torso parts", () => {
    const o = getOutfit("genkai");
    expect(o.gender).toBe("female");
    expect(o.parts.hair).toBeDefined();
    expect(o.parts.torso).toBeDefined();
  });
});

describe("resolveAppearance", () => {
  it("resolveAppearance pairs yusuke with male base", () => {
    const a = resolveAppearance("yusuke");
    expect(a.gender).toBe("male");
    expect(a.base.head).toBeDefined();
    expect(a.outfit.parts.hair).toBeDefined();
  });
});
