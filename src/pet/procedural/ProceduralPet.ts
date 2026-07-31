import { Container, Rectangle } from "pixi.js";
import type { MbtiId, PetGender, PetState, SampleOutfitId } from "../../app/types";
import { DISPLAY_SCALE, PET_ROOT_OFFSET_Y } from "../viewport";
import { AnimationPlayer } from "./AnimationPlayer";
import { getOutfit } from "./outfits";
import {
  DEFAULT_LOCAL_POSES,
  JOINT_IDS,
  JOINT_PARENT,
  MC,
  type JointId,
} from "./skeleton";
import { applyGraphicsSkin, type SkinMounts } from "./skins/graphicsSkin";
import { applyPixelSkin } from "./skins/pixelSkin";

export type SkinMode = "graphics" | "pixel";

export { DISPLAY_SCALE, PET_ROOT_OFFSET_Y } from "../viewport";

/** Head top in model space (y+ down, relative to hip). Neck at -body.h, crown at -body.h - head.h. */
export function headTopLocalY(): number {
  return -(MC.body.h + MC.head.h);
}

/**
 * CSS `bottom` for a speech bubble so its tip sits `gapPx` above the head crown.
 * Tip is 6px below the bubble box (::after).
 */
export function speechBubbleBottomPx(
  viewH: number,
  gapPx = 28,
  tipH = 6,
): number {
  const rootY = viewH - PET_ROOT_OFFSET_Y;
  const headTopFromTop = rootY + headTopLocalY() * DISPLAY_SCALE;
  const headTopFromBottom = viewH - headTopFromTop;
  return headTopFromBottom + gapPx + tipH;
}

/**
 * Procedural pet: shared bone tree + swappable skin + clip player.
 * Root is interactive; feet near local (0,0) with y+ down.
 */
export class ProceduralPet {
  readonly root: Container;
  private readonly bones: Record<JointId, Container>;
  private readonly mounts: SkinMounts;
  private readonly player = new AnimationPlayer();
  private personality: MbtiId = "intj";
  private gender: PetGender = "male";
  private outfitId: SampleOutfitId = "yusuke";
  private skinMode: SkinMode = "pixel";

  constructor() {
    this.root = new Container();
    this.root.eventMode = "static";
    this.root.cursor = "grab";
    // YYH 小体型 + 侧发 / 细肢摆动（模型像素）。
    this.root.hitArea = new Rectangle(-12, -22, 24, 30);

    this.bones = {} as Record<JointId, Container>;
    this.mounts = {} as SkinMounts;

    for (const id of JOINT_IDS) {
      const bone = new Container();
      const mount = new Container();
      bone.addChild(mount);
      this.bones[id] = bone;
      this.mounts[id] = mount;
    }

    // Build hierarchy: parent ← child
    for (const id of JOINT_IDS) {
      const parentId = JOINT_PARENT[id];
      const bone = this.bones[id];
      const pose = DEFAULT_LOCAL_POSES[id];
      bone.x = pose.x;
      bone.y = pose.y;
      bone.rotation = pose.rot;
      if (parentId == null) {
        this.root.addChild(bone);
      } else {
        this.bones[parentId].addChild(bone);
      }
    }

    this.root.scale.set(DISPLAY_SCALE);
    this.applySkin();
  }

  getInteractive(): Container {
    return this.root;
  }

  setSkinMode(mode: SkinMode): void {
    if (mode === this.skinMode) return;
    this.skinMode = mode;
    this.applySkin();
  }

  setPersonality(id: MbtiId): void {
    if (id === this.personality) return;
    this.personality = id;
    this.applySkin();
  }

  setGender(gender: PetGender): void {
    if (gender === this.gender) return;
    this.gender = gender;
    this.applySkin();
  }

  setOutfit(id: SampleOutfitId): void {
    if (id === this.outfitId) return;
    this.outfitId = id;
    this.gender = getOutfit(id).gender;
    this.applySkin();
  }

  getPersonality(): MbtiId {
    return this.personality;
  }

  getGender(): PetGender {
    return this.gender;
  }

  getOutfit(): SampleOutfitId {
    return this.outfitId;
  }

  setState(state: PetState, nowMs: number = performance.now()): void {
    this.player.setState(state, nowMs);
  }

  setFacing(dir: 1 | -1): void {
    this.root.scale.x = dir * DISPLAY_SCALE;
    this.root.scale.y = DISPLAY_SCALE;
  }

  /** Advance animation; call each frame. */
  tick(nowMs: number = performance.now()): void {
    const poses = this.player.sampleResolved(nowMs);
    // 8bit spec：INTJ 沉稳抱臂；ESFP 舒展四肢（温和不夸张）
    if (this.player.getState() === "idle") {
      if (this.personality === "intj") {
        poses.armL.rot = 1.15;
        poses.armR.rot = 0.18;
        poses.legL.rot = 0.06;
        poses.legR.rot = -0.04;
        poses.torso.rot = 0;
        poses.head.rot = 0;
      } else {
        poses.armL.rot = 0.42;
        poses.armR.rot = -0.48;
        poses.legL.rot = 0.14;
        poses.legR.rot = -0.08;
        poses.torso.rot = 0.04;
        poses.head.rot = -0.04;
      }
    }
    for (const id of JOINT_IDS) {
      const bone = this.bones[id];
      const pose = poses[id];
      bone.x = pose.x;
      bone.y = pose.y;
      bone.rotation = pose.rot;
    }
  }

  private applySkin(): void {
    if (this.skinMode === "pixel") {
      applyPixelSkin(this.mounts, this.outfitId);
    } else {
      applyGraphicsSkin(this.mounts, this.outfitId);
    }
  }
}
