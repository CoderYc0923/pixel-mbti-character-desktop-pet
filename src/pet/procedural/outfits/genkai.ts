import type { OutfitDef } from "./types";
import { YYH_FEMALE } from "../yyhMetrics";

/** Genkai — pink hair, green sash, red robe/skirt, purple accents (Image.png). */
export const GENKAI_OUTFIT: OutfitDef = {
  id: "genkai",
  gender: "female",
  palette: {
    skin: 0xf0d0c0,
    hair: 0xe8a0c8,
    hairDark: 0xc03030,
    outfit: 0x38a838,
    outfitDark: 0xd03030,
    shirt: 0x6040a0,
    pants: 0xd03030,
    boot: 0x4030a0,
    accent: 0x6040a0,
    trim: 0x38a838,
    outline: 0xd03030,
  },
  parts: {
    hair: {
      w: 10,
      rows: [
        "0002222000",
        "0022222220",
        "0222222222",
        "2222000222",
      ],
      anchorX: 5,
      anchorY: YYH_FEMALE.head.h,
    },
    torso: {
      w: YYH_FEMALE.body.w,
      rows: [
        "44444",
        "49444",
        "44444",
        "43334",
        "44444",
        "44444",
        "44444",
        "44444",
        "44444",
        "44444",
      ],
      anchorX: Math.floor(YYH_FEMALE.body.w / 2),
      anchorY: 0,
    },
    leg: {
      w: YYH_FEMALE.leg.w,
      rows: ["00", "00", "BB", "BB", "BB"],
      anchorX: 1,
      anchorY: 0,
    },
  },
};
