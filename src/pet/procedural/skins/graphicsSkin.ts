import { Container, Graphics } from "pixi.js";
import type { SampleOutfitId } from "../../../app/types";
import { resolveAppearance } from "../composeAppearance";
import type { PetPalette } from "../palettes";
import { JOINT_IDS, type JointId } from "../skeleton";
import { metricsForGender, type YyhBodyMetrics } from "../yyhMetrics";

export type SkinMounts = Record<JointId, Container>;

/** Flat fill only — YYH reference: no outlines / shadows. */
function drawBlock(
  g: Graphics,
  w: number,
  h: number,
  fill: number,
  ox = 0,
  oy = 0,
): void {
  g.rect(ox - w / 2, oy, w, h);
  g.fill({ color: fill });
}

export function applyGraphicsSkin(
  mounts: SkinMounts,
  outfitId: SampleOutfitId,
): void {
  const { gender, outfit } = resolveAppearance(outfitId);
  const p = outfit.palette;
  const m = metricsForGender(gender);
  for (const id of JOINT_IDS) {
    const mount = mounts[id];
    mount.removeChildren();
    const g = new Graphics();
    drawJoint(g, id, p, m);
    mount.addChild(g);
  }
}

function drawJoint(
  g: Graphics,
  id: JointId,
  p: PetPalette,
  m: YyhBodyMetrics,
): void {
  switch (id) {
    case "hip":
      break;
    case "torso": {
      drawBlock(g, m.body.w, Math.min(4, m.body.h), p.shirt, 0, -4);
      drawBlock(g, m.body.w, Math.min(3, m.body.h), p.pants, 0, 0);
      break;
    }
    case "head":
      drawBlock(g, m.head.w, m.head.h, p.skin, 0, -m.head.h);
      drawBlock(g, m.head.w, 2, p.hair, 0, -m.head.h);
      drawBlock(g, 1, m.eye.h, p.hairDark, -2, -m.head.h + m.eye.fromTop);
      drawBlock(g, 1, m.eye.h, p.hairDark, 1, -m.head.h + m.eye.fromTop);
      break;
    case "armL":
    case "armR":
      drawBlock(g, m.arm.w, m.arm.h + m.hand.h, p.skin, 0, 0);
      break;
    case "legL":
    case "legR":
      drawBlock(g, m.leg.w, Math.max(1, m.leg.h - 1), p.pants, 0, 0);
      drawBlock(g, m.foot.w, m.foot.h, p.boot, 0, m.leg.h - 1);
      break;
  }
}
