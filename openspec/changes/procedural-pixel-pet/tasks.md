## 1. Scaffold procedural module

- [x] 1.1 Create `src/pet/procedural/` with `skeleton.ts` (joint ids, parents, default local poses)
- [x] 1.2 Add clip types + `idle` / `walk` / `grab` / `release` keyframe data module
- [x] 1.3 Implement `AnimationPlayer` (time → joint pose interpolation; loop vs one-shot)
- [x] 1.4 Unit tests for skeleton defaults and clip interpolation / state→clip mapping

## 2. Phase 1 Graphics skin

- [x] 2.1 Implement `palettes.ts` for INTJ and ESFP (v6-inspired colors)
- [x] 2.2 Implement `graphicsSkin.ts` attaching Graphics blocks to each joint mount
- [x] 2.3 Implement `ProceduralPet` assembling skeleton + GraphicsSkin + AnimationPlayer
- [x] 2.4 Wire facing flip and personality palette swap on the same bone tree

## 3. PetRenderer integration

- [x] 3.1 Refactor `PetRenderer` to own `ProceduralPet` instead of PNG frame swaps for the default path
- [x] 3.2 Expose interactive root/hit target; update `DragGrabController` / `main.ts` attach typing as needed
- [x] 3.3 Keep or quarantine `resolveFrameUrl` as legacy; adjust tests that assume PNG-only rendering
- [x] 3.4 Manual smoke: idle/walk/grab/release + INTJ↔ESFP recolor without action PNGs

## 4. Phase 2 pixel skin

- [x] 4.1 Define pixel-part data format and `pixelSkin.ts` mounting on same joints
- [x] 4.2 Author INTJ and ESFP part sets (head/hair/torso/arms/legs/accessory) aligned to v6
- [x] 4.3 Switch default skin to pixel; verify foot stability and distinguishability at ~120px
- [x] 4.4 Update `docs/character-ui-asset-spec.md` to parts + palette + shared clips

## 5. Verification

- [x] 5.1 Run unit tests (`npm test`) and fix regressions
- [ ] 5.2 Manual check with `npm run tauri dev`: animations, personality switch, drag hit target
