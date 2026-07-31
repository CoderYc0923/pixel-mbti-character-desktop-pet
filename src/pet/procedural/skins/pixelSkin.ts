import { Graphics } from "pixi.js";
import type { SampleOutfitId } from "../../../app/types";
import { resolveAppearance } from "../composeAppearance";
import { PART_COLOR_KEYS, type PixelPart } from "../partTypes";
import type { PetPalette } from "../palettes";
import { JOINT_IDS } from "../skeleton";
import type { SkinMounts } from "./graphicsSkin";

function colorForIndex(p: PetPalette, index: number): number | null {
  const key = PART_COLOR_KEYS[index];
  if (!key) return null;
  return p[key];
}

function drawPart(g: Graphics, part: PixelPart, palette: PetPalette): void {
  const ax = part.anchorX ?? part.w / 2;
  const ay = part.anchorY ?? part.rows.length;
  for (let y = 0; y < part.rows.length; y++) {
    const row = part.rows[y]!;
    for (let x = 0; x < Math.min(part.w, row.length); x++) {
      const ch = row[x] ?? "0";
      const idx = Number.parseInt(ch, 16);
      if (!Number.isFinite(idx) || !idx) continue;
      const color = colorForIndex(palette, idx);
      if (color == null) continue;
      g.rect(x - ax, y - ay, 1, 1);
      g.fill({ color });
    }
  }
}

/** Skin + eye only — base mosaics never paint outfit/hair indices. */
function skinFocusedPalette(full: PetPalette): PetPalette {
  return {
    ...full,
    hair: full.skin,
    outfit: full.skin,
    outfitDark: full.skin,
    shirt: full.skin,
    pants: full.skin,
    boot: full.skin,
    accent: full.skin,
    trim: full.skin,
    outline: full.skin,
  };
}

function addPart(
  mount: SkinMounts[keyof SkinMounts],
  part: PixelPart | undefined,
  palette: PetPalette,
): void {
  if (!part) return;
  const g = new Graphics();
  drawPart(g, part, palette);
  mount.addChild(g);
}

/**
 * Composite base body then outfit overlays.
 * Head: hair (fringe behind) then base head so eyes stay on top.
 */
export function applyPixelSkin(
  mounts: SkinMounts,
  outfitId: SampleOutfitId,
): void {
  const { base, outfit } = resolveAppearance(outfitId);
  const palette = outfit.palette;
  const basePalette = skinFocusedPalette(palette);
  const op = outfit.parts;

  for (const id of JOINT_IDS) {
    const mount = mounts[id];
    mount.removeChildren();

    switch (id) {
      case "head": {
        // Fringe behind face → hair first, then head with eyes.
        addPart(mount, op.hair, palette);
        addPart(mount, base.head, basePalette);
        addPart(mount, op.accessory, palette);
        break;
      }
      case "torso": {
        addPart(mount, base.torso, basePalette);
        addPart(mount, op.torso, palette);
        break;
      }
      case "armL":
      case "armR": {
        addPart(mount, base.arm, basePalette);
        addPart(mount, op.arm, palette);
        break;
      }
      case "legL":
      case "legR": {
        addPart(mount, base.leg, basePalette);
        addPart(mount, op.leg, palette);
        break;
      }
      default:
        break;
    }
  }
}
