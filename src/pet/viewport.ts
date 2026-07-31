import { MC } from "./procedural/skeleton";

/**
 * Pet window / Pixi canvas size.
 * Hip sits at (VIEW_W/2, VIEW_H - PET_ROOT_OFFSET_Y); feet hang below hip.
 */

/** YYH 约 20px 模型放大到桌面可读（~150px 高）。 */
export const DISPLAY_SCALE = 7.5;

const MODEL_BELOW_HIP = MC.leg.h;
const FOOT_PAD = 14;

/** Distance from canvas bottom to hip so feet stay inside the window. */
export const PET_ROOT_OFFSET_Y =
  Math.ceil(MODEL_BELOW_HIP * DISPLAY_SCALE) + FOOT_PAD;

/**
 * Logical window size — large enough for full body, long hair, arm swing,
 * and speech-bubble clearance above the head.
 */
export const VIEW_W = 240;
export const VIEW_H = 280;
