# YYH Base + Outfit Layer Design

**Date:** 2026-07-31  
**Status:** Approved (brainstorming)  
**Reference:** `public/characters/Image.png` (Yu Yu Hakusho 8-bit lineup)

## Goal

Trace the male/female body grids from the reference image **pixel-accurately**, then dress them with swappable outfit layers (hair, clothes, shoes, accessories). Phase 1 ships **Yusuke** and **Genkai** as style proofs before MBTI skins.

## Decisions (locked)

| Topic | Choice |
|-------|--------|
| Gender bases | **A:** Male ≈ Yusuke/Kuwabara body; Female ≈ Genkai body |
| Fidelity | **A:** Measure `Image.png` pixel-by-pixel (head, eyes, limbs, feet) |
| Phase 1 delivery | **C:** Trace Yusuke + Genkai as对照样板 first; MBTI outfits later |
| Implementation | Layered mosaic parts on existing Pixi joint tree (not whole-PNG paste, not auto-segment) |

## Architecture

Runtime keeps the current Pixi bone tree (`hip` → `torso` / `head` / `armL|R` / `legL|R`) and clips (`idle` / `walk` / `grab` / `release`).

Parts split into two layers per joint:

| Layer | Contents | Driven by |
|-------|----------|-----------|
| **Base** | Skin head block, vertical bar eyes, 1px arms + square hands, ~2px legs + flat feet | `gender` only (`male` / `female`) |
| **Outfit** | Hair, top, pants/skirt, shoes, belts/cuffs/small props | `OutfitId` |

Draw order inside a joint mount: base skin → outfit fabric. On head: hair placement follows the reference (covers forehead, does not hide eye bars).

Outfit parts share the **same local anchor space** as the base for that joint. Changing outfit never changes base grid metrics.

```text
Image.png (measure)
    → YYH_MALE / YYH_FEMALE constants
    → baseParts[gender]
    → outfitParts[outfitId]
    → pixelSkin: mount base then outfit
```

## Pixel measurement & base specs

**Source of truth:** `public/characters/Image.png` only.

Process:

1. Crop character columns at high zoom.
2. Record head W/H, eye size/gap/vertical position, torso W/H, arm thickness/length, leg thickness/length, foot protrusion.
3. Store as named constants (e.g. `YYH_MALE`, `YYH_FEMALE`) with comments citing the reference crop.
4. Mosaic strings must match those numbers; no “roughly similar” proportions.

**Male base (Yusuke body; Kuwabara shares skeleton):**

- Large square/rect head; head width ≥ torso width.
- Eyes: two vertical bars (~1×2), fixed gap.
- Torso: vertical rectangle, slightly narrower than head.
- Arms: **1px** wide, hang to hip; **2×2** hand blocks.
- Legs: **~2px** pillars; flat foot/shoe blocks at bottom.
- Flat fills only: no outline, no shade, no gradient.

**Female base (Genkai body):**

- Same grid logic; metrics taken from Genkai (jaw/shoulder vs head, torso–leg join for later robe/skirt anchors).
- Same limb rules: 1px arms, ~2px legs.

**Base must not include:** hair, clothes, or shoe *style* pixels (feet may exist as naked foot blocks until outfit shoes cover them).

Model stays ~20–24px tall; `DISPLAY_SCALE` enlarges for desktop visibility.

## Phase 1 outfits

| OutfitId | Trace target | Outfit cues |
|----------|--------------|-------------|
| `yusuke` | Center-left green hair | Dark green slick hair, yellow tank, dark blue pants/wristbands, green shoes |
| `genkai` | Leftmost | Pink flared hair, green/red robe blocks, purple sash, blue accents |

**Dev switch:** tray or config sample mode `yusuke` | `genkai` for side-by-side check against the PNG.

**After phase 1 approval:** same bases; add `intj_male` / `intj_female` / `esfp_male` / `esfp_female` outfits (out of phase 1 scope).

Shoes draw on leg mounts and cover base foot color; pants/skirt cover upper legs; tops cover torso; sleeves may cover the top few arm pixels.

## Animation

Keep existing clips with **milder** limb swings so 1px arms do not visually disconnect. Phase 1 acceptance prioritizes **standing likeness** to the reference; walk is secondary. Outfit sleeves may overlap +1px on the upper arm to hide joint gaps.

## File / module sketch (implementation later)

- `src/pet/procedural/yyhMetrics.ts` — measured constants from Image.png  
- `src/pet/procedural/baseParts.ts` — male/female base mosaics  
- `src/pet/procedural/outfits/{yusuke,genkai}.ts` — outfit mosaics + palettes  
- `src/pet/procedural/skins/pixelSkin.ts` — draw base then outfit  
- Config/tray: sample outfit id for phase 1  

Existing `parts.ts` / personality-only part sets are replaced or reduced to outfit registry.

## Out of scope (phase 1)

- INTJ / ESFP outfits  
- Other four reference characters (Kuwabara, Kurama, Hiei, Koenma)  
- Automatic PNG layer segmentation  
- Full PNG action frame sets  

## Risks

- Low-res reference: ambiguous pixels resolved by visual side-by-side; document judgment in metric comments.  
- 1px arm rotation gaps: milder clips + optional sleeve overlap.

## Acceptance criteria

1. At high zoom, Yusuke/Genkai builds align with Image.png on **head width, eye placement, arm thickness, foot shape**.  
2. With outfit layer removed, a readable skin-tone mannequin remains.  
3. Switching Yusuke ↔ Genkai only swaps outfit (+ gender base); joint topology unchanged.  
4. Drag, roam, and speech bubble still work.

## Non-goals for this design doc

- Implementation task checklist (belongs in writing-plans)  
- Updating all of `docs/character-ui-asset-spec.md` (follow-up when MBTI outfits land)
