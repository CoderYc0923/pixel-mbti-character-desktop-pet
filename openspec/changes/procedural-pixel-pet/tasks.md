## 1. Scaffold procedural module

- [ ] 1.1 Create `src/pet/procedural/` with `skeleton.ts` (joint ids, parents, default local poses)
- [ ] 1.2 Add clip types + `idle` / `walk` / `grab` / `release` keyframe data module
- [ ] 1.3 Implement `AnimationPlayer` (time → joint pose interpolation; loop vs one-shot)
- [ ] 1.4 Unit tests for skeleton defaults and clip interpolation / state→clip mapping

## 2. Phase 1 Graphics skin

- [ ] 2.1 Implement `palettes.ts` for INTJ and ESFP (v6-inspired colors)
- [ ] 2.2 Implement `graphicsSkin.ts` attaching Graphics blocks to each joint mount
- [ ] 2.3 Implement `ProceduralPet` assembling skeleton + GraphicsSkin + AnimationPlayer
- [ ] 2.4 Wire facing flip and personality palette swap on the same bone tree

## 3. PetRenderer integration

- [ ] 3.1 Refactor `PetRenderer` to own `ProceduralPet` instead of PNG frame swaps for the default path
- [ ] 3.2 Expose interactive root/hit target; update `DragGrabController` / `main.ts` attach typing as needed
- [ ] 3.3 Keep or quarantine `resolveFrameUrl` as legacy; adjust tests that assume PNG-only rendering
- [ ] 3.4 Manual smoke: idle/walk/grab/release + INTJ↔ESFP recolor without action PNGs

## 4. Phase 2 pixel skin

- [ ] 4.1 Define pixel-part data format and `pixelSkin.ts` mounting on same joints
- [ ] 4.2 Author INTJ and ESFP part sets (head/hair/torso/arms/legs/accessory) aligned to v6
- [ ] 4.3 Switch default skin to pixel; verify foot stability and distinguishability at ~120px
- [ ] 4.4 Update `docs/character-ui-asset-spec.md` to parts + palette + shared clips

## 5. Verification

- [ ] 5.1 Run unit tests (`npm test`) and fix regressions
- [ ] 5.2 Manual check with `npm run tauri dev`: animations, personality switch, drag hit target
