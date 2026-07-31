import type { PetGender } from "../../app/types";

export type YyhBodyMetrics = {
  head: { w: number; h: number };
  body: { w: number; h: number };
  arm: { w: number; h: number };
  leg: { w: number; h: number };
  eye: { w: number; h: number; gap: number; fromTop: number };
  hand: { w: number; h: number };
  foot: { w: number; h: number };
};

/** Male base — Yusuke body grid from Image.png (fill after measure script). */
// Yusuke crop x=146..194 y=65..181 scale=5
export const YYH_MALE: YyhBodyMetrics = {
  head: { w: 6, h: 7 },
  body: { w: 5, h: 8 },
  arm: { w: 1, h: 7 },
  leg: { w: 2, h: 9 },
  eye: { w: 1, h: 2, gap: 2, fromTop: 3 },
  hand: { w: 2, h: 2 },
  foot: { w: 3, h: 1 },
};

/** Female base — Genkai body grid from Image.png (fill after measure script). */
// Genkai crop x=41..88 y=74..180 scale=5
export const YYH_FEMALE: YyhBodyMetrics = {
  head: { w: 8, h: 7 },
  body: { w: 5, h: 10 },
  arm: { w: 1, h: 9 },
  leg: { w: 2, h: 4 },
  eye: { w: 1, h: 2, gap: 2, fromTop: 4 },
  hand: { w: 2, h: 2 },
  foot: { w: 3, h: 1 },
};

export function metricsForGender(gender: PetGender): YyhBodyMetrics {
  return gender === "female" ? YYH_FEMALE : YYH_MALE;
}
