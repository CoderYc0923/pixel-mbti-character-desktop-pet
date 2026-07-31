# YYH Base + Outfit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pixel-trace male/female bases from `public/characters/Image.png`, layer Yusuke/Genkai outfits on the existing Pixi joint tree, and switch samples via config/tray for visual acceptance before any MBTI outfits.

**Architecture:** Split mosaic parts into `baseParts[gender]` (skin, eyes, bare limbs) and `outfitParts[outfitId]` (hair, clothes, shoes). `pixelSkin` draws base then outfit on each joint mount. Metrics live in `yyhMetrics.ts` measured from the reference PNG (quantize upscaled art to a logical pixel grid). Keep existing bones/clips; soften walk amplitudes for 1px arms.

**Tech Stack:** TypeScript, Vitest, PixiJS 8, Tauri 2 (tray/config), existing `src/pet/procedural/*`.

## Global Constraints

- Source of truth: `public/characters/Image.png` only for proportions.
- Male base ≈ Yusuke body; female base ≈ Genkai body.
- Flat fills: no outline, no shade, no gradient.
- Arms **1 logical px** wide; legs **~2 logical px**; square/flat hands/feet.
- Phase 1 outfits: `yusuke` | `genkai` only — no INTJ/ESFP outfits yet.
- Joint topology unchanged (`hip`, `torso`, `head`, `armL`, `armR`, `legL`, `legR`).
- Prefer TDD; commit after each task.

---

## File map

| File | Responsibility |
|------|----------------|
| `scripts/measure-yyh-image.py` | Crop/quantize helper; print logical metrics |
| `src/pet/procedural/yyhMetrics.ts` | Locked numeric grid (head/body/arm/leg/eye) |
| `src/pet/procedural/skeleton.ts` | `MC` + default poses driven by metrics |
| `src/pet/procedural/partTypes.ts` | Shared `PixelPart`, color key map, `OutfitId` |
| `src/pet/procedural/baseParts.ts` | Male/female base mosaics only |
| `src/pet/procedural/outfits/yusuke.ts` | Yusuke palette + outfit parts |
| `src/pet/procedural/outfits/genkai.ts` | Genkai palette + outfit parts |
| `src/pet/procedural/outfits/index.ts` | Registry `getOutfit(id)` |
| `src/pet/procedural/skins/pixelSkin.ts` | Draw base → outfit |
| `src/pet/procedural/ProceduralPet.ts` | `setGender` / `setOutfit` / apply skin |
| `src/pet/PetRenderer.ts` | Facade for outfit |
| `src/app/types.ts` | `SampleOutfitId` |
| `src/app/config.ts` | `sampleOutfit` field + sanitize |
| `src-tauri/src/commands/config.rs` | Persist `sampleOutfit` |
| `src-tauri/src/tray.rs` | Menu: 样板 幽助/幻海 |
| `src/main.ts` | Apply outfit from config |
| `src/pet/procedural/clips.ts` | Milder walk/idle amplitudes |
| `src/pet/viewport.ts` | Scale/root offset for ~22px model |
| `tests/yyhMetrics.test.ts` | Metric invariants |
| `tests/baseOutfitLayers.test.ts` | Base/outfit registry + draw-order contract |
| `tests/configSanitize.test.ts` | `sampleOutfit` sanitize |

Deprecate personality-keyed `parts.ts` / `getPartSet` for runtime (delete or leave unused stub removed in Task 4).

---

### Task 1: Measure Image.png → `yyhMetrics.ts`

**Files:**
- Create: `scripts/measure-yyh-image.py`
- Create: `src/pet/procedural/yyhMetrics.ts`
- Test: `tests/yyhMetrics.test.ts`
- Modify: `src/pet/procedural/skeleton.ts`

**Interfaces:**
- Produces:
  - `export type YyhBodyMetrics = { head: { w: number; h: number }; body: { w: number; h: number }; arm: { w: number; h: number }; leg: { w: number; h: number }; eye: { w: number; h: number; gap: number; fromTop: number }; hand: { w: number; h: number }; foot: { w: number; h: number } }`
  - `export const YYH_MALE: YyhBodyMetrics`
  - `export const YYH_FEMALE: YyhBodyMetrics`
  - `export function metricsForGender(gender: "male" | "female"): YyhBodyMetrics`

- [ ] **Step 1: Write failing metrics tests**

```ts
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
```

- [ ] **Step 2: Run test — expect FAIL (module missing)**

Run: `npx vitest run tests/yyhMetrics.test.ts`  
Expected: FAIL cannot find module `yyhMetrics`

- [ ] **Step 3: Add measure script and fill metrics from the PNG**

`scripts/measure-yyh-image.py` should:

1. Load `public/characters/Image.png`.
2. Note the art is **upscaled/smoothed** — detect approximate block scale (try integer scales 4–8 by scoring color uniformity per cell), or crop known regions and manually confirm.
3. Print suggested `head/body/arm/leg/eye` for leftmost character (Genkai) and Yusuke (green hair / yellow torso in the lineup).
4. Engineer copies confirmed numbers into `yyhMetrics.ts` with comments like `// Genkai crop x=… scale=…`.

Create `yyhMetrics.ts` with real measured values (placeholder numbers below must be replaced by script output before commit — do not leave 0):

```ts
import type { PetGender } from "../../app/types";

export type YyhBodyMetrics = {
  head: { w: number; h: number };
  body: { w: number; h: number };
  arm: { w: number; h: number };
  leg: { w: number; h: number };
  eye: { w: number; h: number; gap: number; fromTop: number };
  hand: { w: number; h: number };
  foot: { w: number; h: number };
};

/** Male base — Yusuke body grid from Image.png (fill after measure script). */
export const YYH_MALE: YyhBodyMetrics = {
  head: { w: 7, h: 7 },
  body: { w: 4, h: 7 },
  arm: { w: 1, h: 6 },
  leg: { w: 2, h: 5 },
  eye: { w: 1, h: 2, gap: 2, fromTop: 3 },
  hand: { w: 2, h: 2 },
  foot: { w: 3, h: 1 },
};

/** Female base — Genkai body grid from Image.png (fill after measure script). */
export const YYH_FEMALE: YyhBodyMetrics = {
  head: { w: 7, h: 7 },
  body: { w: 4, h: 7 },
  arm: { w: 1, h: 6 },
  leg: { w: 2, h: 5 },
  eye: { w: 1, h: 2, gap: 2, fromTop: 3 },
  hand: { w: 2, h: 2 },
  foot: { w: 3, h: 1 },
};

export function metricsForGender(gender: PetGender): YyhBodyMetrics {
  return gender === "female" ? YYH_FEMALE : YYH_MALE;
}
```

Update `skeleton.ts` so `MC` matches male metrics (joint placement baseline; female limb mosaics may be 1px narrower in parts only if measured):

```ts
import { YYH_MALE } from "./yyhMetrics";

export const MC = {
  head: { w: YYH_MALE.head.w, h: YYH_MALE.head.h },
  body: { w: YYH_MALE.body.w, h: YYH_MALE.body.h },
  arm: { w: YYH_MALE.arm.w, h: YYH_MALE.arm.h },
  leg: { w: YYH_MALE.leg.w, h: YYH_MALE.leg.h },
} as const;
```

Adjust `DEFAULT_LOCAL_POSES` arm x to `±(MC.body.w / 2 + 0.5)` and leg x to `±(MC.leg.w / 2 + 0.5)`.

- [ ] **Step 4: Run tests — expect PASS**

Run: `npx vitest run tests/yyhMetrics.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/measure-yyh-image.py src/pet/procedural/yyhMetrics.ts src/pet/procedural/skeleton.ts tests/yyhMetrics.test.ts
git commit -m "feat: lock YYH body metrics from Image.png"
```

---

### Task 2: Shared part types + base mosaics

**Files:**
- Create: `src/pet/procedural/partTypes.ts`
- Create: `src/pet/procedural/baseParts.ts`
- Test: `tests/baseOutfitLayers.test.ts`
- Modify: (none yet for skin)

**Interfaces:**
- Consumes: `YYH_MALE`, `YYH_FEMALE`, `metricsForGender` from `yyhMetrics.ts`
- Produces:
  - `export type PixelPart = { w: number; rows: readonly string[]; anchorX?: number; anchorY?: number }`
  - `export type BasePartSet = Partial<Record<"head" | "torso" | "arm" | "leg", PixelPart>>`
  - `export const PART_COLOR_KEYS` (same index map as today)
  - `export function getBaseParts(gender: PetGender): BasePartSet`
  - Base mosaics use only indices: `1` skin, `8` eye (`hairDark`), `0` empty — no hair/outfit colors

- [ ] **Step 1: Write failing layer-contract tests**

```ts
import { describe, expect, it } from "vitest";
import { getBaseParts } from "../src/pet/procedural/baseParts";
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
```

- [ ] **Step 2: Run test — expect FAIL**

Run: `npx vitest run tests/baseOutfitLayers.test.ts`  
Expected: FAIL missing `baseParts`

- [ ] **Step 3: Implement `partTypes.ts` and `baseParts.ts`**

`partTypes.ts`: move `PixelPart` + `PART_COLOR_KEYS` here (copy from current `parts.ts`).

`baseParts.ts`: hand-author mosaics from metrics — rectangular skin head with two `8` eye columns at `eye.fromTop` / `gap`; torso solid `1`; arm column of `1` ending in `hand` block; leg columns of `1` ending in `foot` row. Female may use slightly tapered chin rows (still only `0`/`1`/`8`) if Genkai measure differs.

- [ ] **Step 4: Run tests — expect PASS**

Run: `npx vitest run tests/baseOutfitLayers.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/pet/procedural/partTypes.ts src/pet/procedural/baseParts.ts tests/baseOutfitLayers.test.ts
git commit -m "feat: add YYH male/female base mosaics"
```

---

### Task 3: Yusuke + Genkai outfits registry

**Files:**
- Create: `src/pet/procedural/outfits/yusuke.ts`
- Create: `src/pet/procedural/outfits/genkai.ts`
- Create: `src/pet/procedural/outfits/index.ts`
- Modify: `tests/baseOutfitLayers.test.ts`
- Modify: `src/app/types.ts` (add `SampleOutfitId`)

**Interfaces:**
- Produces:
  - `export type SampleOutfitId = "yusuke" | "genkai"` in `src/app/types.ts`
  - `export type OutfitPartSet = Partial<Record<"hair" | "torso" | "arm" | "leg" | "accessory", PixelPart>>`
  - `export type OutfitDef = { id: SampleOutfitId; gender: PetGender; palette: PetPalette; parts: OutfitPartSet }`
  - `export function getOutfit(id: SampleOutfitId): OutfitDef`
  - Palettes: flat YYH colors (Yusuke green/yellow/blue; Genkai pink/green/red/purple) mapped into existing `PetPalette` fields (`hair`, `outfit`, `shirt`, `pants`, `boot`, `accent`, …). Unused keys may duplicate used ones (no extra shade).

- [ ] **Step 1: Extend tests for outfit registry**

Append to `tests/baseOutfitLayers.test.ts`:

```ts
import { getOutfit } from "../src/pet/procedural/outfits";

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
```

- [ ] **Step 2: Run — expect FAIL**

Run: `npx vitest run tests/baseOutfitLayers.test.ts`  
Expected: FAIL missing outfits module

- [ ] **Step 3: Implement outfit modules**

Trace hair/clothes/shoes from Image.png into mosaic strings. Hair may be wider than head (`w > head.w`) with anchors centered. Arm outfit: optional cuff strips at top; leg outfit: pants upper rows + boot bottom rows covering base feet.

`outfits/index.ts`:

```ts
import type { SampleOutfitId } from "../../../app/types";
import { GENKAI_OUTFIT } from "./genkai";
import { YUSUKE_OUTFIT } from "./yusuke";
import type { OutfitDef } from "./types"; // or define OutfitDef in index

const REGISTRY: Record<SampleOutfitId, OutfitDef> = {
  yusuke: YUSUKE_OUTFIT,
  genkai: GENKAI_OUTFIT,
};

export function getOutfit(id: SampleOutfitId): OutfitDef {
  return REGISTRY[id];
}
```

Add `SampleOutfitId` to `src/app/types.ts`.

- [ ] **Step 4: Run — expect PASS**

Run: `npx vitest run tests/baseOutfitLayers.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/app/types.ts src/pet/procedural/outfits tests/baseOutfitLayers.test.ts
git commit -m "feat: add Yusuke and Genkai outfit mosaics"
```

---

### Task 4: pixelSkin draws base then outfit; wire ProceduralPet

**Files:**
- Modify: `src/pet/procedural/skins/pixelSkin.ts`
- Modify: `src/pet/procedural/ProceduralPet.ts`
- Modify: `src/pet/PetRenderer.ts`
- Modify: `src/pet/procedural/skins/graphicsSkin.ts` (flat blocks using metrics; no stroke)
- Delete or stop importing: `src/pet/procedural/parts.ts` (if unused)
- Modify: `tests/baseOutfitLayers.test.ts` (optional pure helper test)

**Interfaces:**
- Consumes: `getBaseParts`, `getOutfit`
- Produces:
  - `applyPixelSkin(mounts, gender, outfitId: SampleOutfitId): void`
  - `ProceduralPet.setOutfit(id: SampleOutfitId): void` — also sets gender from `getOutfit(id).gender`
  - `ProceduralPet.getOutfit(): SampleOutfitId`
  - `PetRenderer.setOutfit` / `getOutfit`

- [ ] **Step 1: Write failing test for compose helper**

Add `src/pet/procedural/composeAppearance.ts`:

```ts
export function resolveAppearance(outfitId: SampleOutfitId): {
  gender: PetGender;
  base: BasePartSet;
  outfit: OutfitDef;
} {
  const outfit = getOutfit(outfitId);
  return { gender: outfit.gender, base: getBaseParts(outfit.gender), outfit };
}
```

Test:

```ts
it("resolveAppearance pairs yusuke with male base", () => {
  const a = resolveAppearance("yusuke");
  expect(a.gender).toBe("male");
  expect(a.base.head).toBeDefined();
  expect(a.outfit.parts.hair).toBeDefined();
});
```

- [ ] **Step 2: Run — expect FAIL until helper exists**

- [ ] **Step 3: Implement compose + pixelSkin draw order**

For each joint:

1. `mount.removeChildren()`
2. Draw base part for that joint (head/torso/arm/leg) with **skin-focused palette** derived from outfit palette but mapping outfit indices unused on base (only skin + eye).
3. Draw outfit overlay part with full outfit palette.
4. Head: draw base head, then hair, ensuring eyes stay visible (hair rows leave eye cells empty / drawn under eyes — prefer **base head after hair** if hair is background fringe only; match reference: fringe behind face → hair first, then head with eyes).

Use outfit.palette for all color lookups.

Update `ProceduralPet.applySkin()` to call `applyPixelSkin(this.mounts, this.outfitId)` via `resolveAppearance`.

Default `outfitId: SampleOutfitId = "yusuke"`.

- [ ] **Step 4: Run unit tests + `npx tsc --noEmit`**

Expected: PASS / no errors

- [ ] **Step 5: Commit**

```bash
git add src/pet/procedural/composeAppearance.ts src/pet/procedural/skins/pixelSkin.ts src/pet/procedural/ProceduralPet.ts src/pet/PetRenderer.ts src/pet/procedural/skins/graphicsSkin.ts tests/baseOutfitLayers.test.ts
git commit -m "feat: composite YYH base and outfit layers in pixel skin"
```

---

### Task 5: Config + tray sample switch + milder clips + viewport

**Files:**
- Modify: `src/app/config.ts`
- Modify: `src-tauri/src/commands/config.rs`
- Modify: `src-tauri/src/tray.rs`
- Modify: `src/main.ts`
- Modify: `src/pet/procedural/clips.ts`
- Modify: `src/pet/viewport.ts`
- Modify: `tests/configSanitize.test.ts`
- Modify: `tests/configDefaults.test.ts`
- Modify: `src/ui/contextMenu.ts` (optional sample actions)

**Interfaces:**
- `AppConfig.sampleOutfit: SampleOutfitId` default `"yusuke"`
- sanitize invalid → `"yusuke"`
- Tray submenu「样板」→ 幽助 / 幻海 → persist + emit `pet-config-updated`
- `applyRuntime`: `pet.setOutfit(next.sampleOutfit)`
- Walk clip peak `|rot|` on legs ≤ `0.4`, arms ≤ `0.32`

- [ ] **Step 1: Failing sanitize tests**

```ts
it("keeps valid sampleOutfit", () => {
  expect(sanitizeConfig({ sampleOutfit: "genkai" }).sampleOutfit).toBe("genkai");
});
it("falls back sampleOutfit", () => {
  expect(sanitizeConfig({ sampleOutfit: "kurama" as "yusuke" }).sampleOutfit).toBe("yusuke");
});
```

- [ ] **Step 2: Run — expect FAIL**

- [ ] **Step 3: Implement config/tray/main/clips/viewport**

Rust `AppConfig` add `sample_outfit` with serde `camelCase` `sampleOutfit`, default `"yusuke"`, validate `yusuke|genkai`.

Viewport: `DISPLAY_SCALE` high enough that ~22px model ≈ 120–160px on screen (e.g. scale `6`); recompute `PET_ROOT_OFFSET_Y` from `MC.leg.h`.

- [ ] **Step 4: Run `npm test` and `cargo check --manifest-path src-tauri/Cargo.toml`**

Expected: all green

- [ ] **Step 5: Commit**

```bash
git add src/app/config.ts src-tauri/src/commands/config.rs src-tauri/src/tray.rs src/main.ts src/pet/procedural/clips.ts src/pet/viewport.ts tests/configSanitize.test.ts tests/configDefaults.test.ts src/ui/contextMenu.ts
git commit -m "feat: tray sample outfits Yusuke/Genkai and soften clips"
```

---

### Task 6: Manual acceptance + doc pointer

**Files:**
- Modify: `docs/character-ui-asset-spec.md` — short note that phase-1 visual baseline is YYH Image.png bases + sample outfits (link to design spec)
- No new product features

- [ ] **Step 1: Manual checklist (tauri dev)**

Run: `npm run tauri dev`  
Check:

1. Default shows Yusuke-like figure; tray → 幻海 swaps to Genkai.
2. Side-by-side with `public/characters/Image.png`: head width, eye bars, 1px arms, foot blocks.
3. Temporarily comment outfit draw in `pixelSkin` (or add debug flag if already present) — skin mannequin still readable; revert before commit.
4. Drag / roam / bubble still work.

- [ ] **Step 2: Update asset spec pointer (2–4 sentences + link)**

- [ ] **Step 3: Commit**

```bash
git add docs/character-ui-asset-spec.md
git commit -m "docs: point character asset baseline at YYH base+outfit"
```

---

## Spec coverage self-check

| Spec requirement | Task |
|------------------|------|
| Pixel measure from Image.png | Task 1 |
| Male/female bases, no clothes in base | Task 2 |
| Yusuke/Genkai outfits | Task 3 |
| Base then outfit draw order | Task 4 |
| Dev switch tray/config | Task 5 |
| Milder animation | Task 5 |
| Acceptance / mannequin / no topo change | Tasks 4–6 |
| No INTJ/ESFP in phase 1 | Honored (no task) |

## Placeholder scan

No TBD steps; measure script may adjust numeric literals in Task 1 — tests enforce band/invariants rather than exact unofficial numbers.
