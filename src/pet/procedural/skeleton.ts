/**
 * YYH 8bit 块状参考（public/characters/Image.png）× MBTI 官方剪影/配色。
 * 大方头、细肢（臂 1px / 腿 2px）、无描边平涂、总高约 20–22px。
 */

import { YYH_MALE } from "./yyhMetrics";

export type JointId =
  | "hip"
  | "torso"
  | "head"
  | "armL"
  | "armR"
  | "legL"
  | "legR";

export type JointPose = {
  x: number;
  y: number;
  rot: number;
};

/** Joint placement baseline from measured Yusuke (YYH_MALE) grid. */
export const MC = {
  head: { w: YYH_MALE.head.w, h: YYH_MALE.head.h },
  body: { w: YYH_MALE.body.w, h: YYH_MALE.body.h },
  arm: { w: YYH_MALE.arm.w, h: YYH_MALE.arm.h },
  leg: { w: YYH_MALE.leg.w, h: YYH_MALE.leg.h },
} as const;

export const MODEL_HEIGHT = MC.head.h + MC.body.h + MC.leg.h;
export const CANVAS = { w: 24, h: 28 } as const;

export const JOINT_IDS: readonly JointId[] = [
  "hip",
  "torso",
  "head",
  "armL",
  "armR",
  "legL",
  "legR",
] as const;

export const JOINT_PARENT: Record<JointId, JointId | null> = {
  hip: null,
  torso: "hip",
  head: "torso",
  armL: "torso",
  armR: "torso",
  legL: "hip",
  legR: "hip",
};

/** 轻微不对称；臂贴身垂下（参考图默认站姿）。 */
export const DEFAULT_LOCAL_POSES: Record<JointId, JointPose> = {
  hip: { x: 0, y: 0, rot: 0 },
  torso: { x: 0, y: -MC.body.h / 2, rot: 0 },
  head: { x: 0, y: -MC.body.h / 2, rot: 0 },
  armL: {
    x: -(MC.body.w / 2 + 0.5),
    y: -MC.body.h / 2 + 1,
    rot: 0.04,
  },
  armR: {
    x: MC.body.w / 2 + 0.5,
    y: -MC.body.h / 2 + 1,
    rot: -0.06,
  },
  legL: { x: -(MC.leg.w / 2 + 0.5), y: 0, rot: 0.05 },
  legR: { x: MC.leg.w / 2 + 0.5, y: 0, rot: -0.03 },
};
