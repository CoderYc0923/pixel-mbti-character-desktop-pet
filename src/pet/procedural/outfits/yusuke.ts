import type { OutfitDef } from "./types";
import { YYH_MALE } from "../yyhMetrics";

/** Yusuke — green hair, yellow tank, dark blue pants/wristbands (Image.png). */
export const YUSUKE_OUTFIT: OutfitDef = {
  id: "yusuke",
  gender: "male",
  palette: {
    skin: 0xd4a878,
    hair: 0x2a6b4a,
    hairDark: 0x181818,
    outfit: 0x3a4a8c,
    outfitDark: 0x3a4a8c,
    shirt: 0xf0d030,
    pants: 0x3a4a8c,
    boot: 0x3a4a8c,
    accent: 0x3a4a8c,
    trim: 0x3a4a8c,
    outline: 0x3a4a8c,
  },
  parts: {
    hair: {
      w: 8,
      rows: [
        "00222200",
        "02222220",
        "22222222",
        "22000022",
      ],
      anchorX: 4,
      anchorY: YYH_MALE.head.h,
    },
    torso: {
      w: YYH_MALE.body.w,
      rows: Array.from({ length: YYH_MALE.body.h }, () => "99999"),
      anchorX: Math.floor(YYH_MALE.body.w / 2),
      anchorY: 0,
    },
    arm: {
      w: 1,
      rows: ["7", "7", "0", "0", "0", "0", "0", "0", "0"],
      anchorX: 0,
      anchorY: 0,
    },
    leg: {
      w: YYH_MALE.leg.w,
      rows: [
        "77",
        "77",
        "77",
        "77",
        "77",
        "77",
        "77",
        "BB",
        "BB",
        "BB",
      ],
      anchorX: 1,
      anchorY: 0,
    },
  },
};
