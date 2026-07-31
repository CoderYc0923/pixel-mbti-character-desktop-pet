# Procedural Pixel Pet (Skeleton + Outfit) Design

> Date: 2026-07-31  
> Status: Approved for planning  
> Change: `procedural-pixel-pet`  
> Approach: Phase 1 Graphics placeholders → Phase 2 pixel part skins

## Problem

Shipping full idle/walk/grab/release PNG sets per personality is too slow (AI image generation + transparency/anchor cleanup). The project already renders with PixiJS; the bottleneck is art production, not the canvas.

## Goals

- Draw the pet with code via a shared skeleton + outfit system in Pixi.
- Match the *spirit* of locked v6 portraits (silhouette cues, palette) without loading those large PNGs at runtime.
- Make new animations cheap (add keyframe clips, not new image sets).
- Keep BehaviorFsm / Roamer / DragGrab working through a stable `PetRenderer` surface.

## Non-goals

- Batch AI generation of action frames.
- Full 16-personality art in this change (only INTJ + ESFP; APIs reserve palette/part IDs).
- Reworking speech bubbles, tray, or chatter (except hit-target adjustments if needed).
- Fixing Windows transparent-window / drag regressions as part of this design (tracked separately if needed).

## Decision

**Phase 1 then Phase 2:**

1. **Phase 1** — `Pixi.Graphics` block figures on a shared bone tree + shared animation clips; personalities differ by palette (and tiny accessory color blocks).
2. **Phase 2** — Same mount points swap to hand-authored pixel part textures (pixel matrices in TS). Clips stay; only the skin upgrades.

v6 `portrait.png` files are **reference only** for authors; runtime does not depend on `public/characters/**` frame fallbacks.

## Architecture

```
BehaviorFsm / Roamer / DragGrab
            │  setState / setFacing / setPersonality
            ▼
     PetRenderer (stable API)
            │
            ▼
   ProceduralPet (Container bone tree)
     hip → torso → head, armL, armR
     hip → legL, legR
            │
   Phase 1: GraphicsSkin (palette)
   Phase 2: PixelSkin (part textures)
            │
   AnimationPlayer: idle | walk | grab | release
```

## Modules (`src/pet/procedural/`)

| Module | Role |
|--------|------|
| `skeleton.ts` | Joint ids, default local poses, parent links |
| `AnimationPlayer.ts` | Play clips by `PetState`; loop vs one-shot |
| `skins/graphicsSkin.ts` | Phase 1 Graphics per mount |
| `skins/pixelSkin.ts` | Phase 2 pixel parts (stub OK in Phase 1) |
| `palettes.ts` | INTJ / ESFP palettes aligned to v6 cues |
| `ProceduralPet.ts` | Assemble skeleton + skin + player |

### Animation data

```ts
type JointPose = { rot?: number; x?: number; y?: number };
type Keyframe = { t: number; joints: Partial<Record<JointId, JointPose>> };
type Clip = { loop: boolean; durationMs: number; keys: Keyframe[] };
```

Clips: `idle` (breathing sway), `walk` (leg/arm cycle), `grab`, `release`. Personality differences prefer palette/parts; optional per-personality clip overrides later.

### PetRenderer changes

- Own a `ProceduralPet` instead of PNG `Sprite` swaps.
- Interaction target: root `Container` (or dedicated hit area) with `eventMode = "static"` so drag/grab still attach.
- `resolveFrameUrl` / PNG fallback become legacy/optional; Phase 1 default path skips them.

## Migration

| Phase | Deliverable |
|-------|-------------|
| 1 | Block pet animates; INTJ↔ESFP recolors; no action PNGs required |
| 2 | Pixel parts; recognizable at ~120px; feet stable; update `character-ui-asset-spec.md` to parts+palette |

## Risks

| Risk | Mitigation |
|------|------------|
| Graphics look too crude for UX judgment | Phase 1 accepts “moves correctly”; polish in Phase 2 |
| `getSprite(): Sprite` breaks callers | Widen to `Container` / shared interactive display object |
| Old frame URL tests fail | Keep as legacy or retarget to procedural contracts |

## Acceptance

1. Phase 1: Full idle/walk/grab/release + personality recolor with **no** character action PNGs.
2. Roam/drag still driven by existing controllers via `PetRenderer`.
3. Phase 2: INTJ vs ESFP distinguishable at ~120px height; no foot pop on personality switch.
4. Adding a new animation = new clip data only (no new image set).

## Testing

- Unit: skeleton defaults, clip interpolation, state→clip mapping.
- Manual: animation transitions; personality switch; drag/grab hit target.
