import type { MbtiId, PetGender } from "../../app/types";

export type PetPalette = {
  skin: number;
  hair: number;
  hairDark: number;
  outfit: number;
  outfitDark: number;
  shirt: number;
  pants: number;
  boot: number;
  accent: number;
  trim: number;
  outline: number;
};

/**
 * YYH 平涂块色 + 16P 官方线稿主色（INTJ 紫系军装 / ESFP 褐上衣+黄裙）。
 * 无渐变阴影；outline 占位不用。
 */
const INTJ: PetPalette = {
  skin: 0xf0c8a8,
  hair: 0x6b4a8c, // 官方紫发
  hairDark: 0x1a1020, // 方块瞳
  outfit: 0x5a3d78, // 军装紫
  outfitDark: 0x5a3d78,
  shirt: 0xd4c4e4, // 浅领
  pants: 0x4a3268,
  boot: 0x3a2458,
  accent: 0xe8e0d0, // 卷轴浅底
  trim: 0x5a8ccc, // 卷轴蓝标
  outline: 0x5a3d78,
};

const ESFP: PetPalette = {
  skin: 0xf2cbb0,
  hair: 0x3a3a44, // 官方深灰几何发
  hairDark: 0x18181e,
  outfit: 0x6b4a30, // 褐无袖
  outfitDark: 0x6b4a30,
  shirt: 0x6b4a30,
  pants: 0xf0c830, // 黄裙/裤
  boot: 0xe8b820,
  accent: 0xffe04a, // 闪光
  trim: 0xff6b8a, // 笑唇点缀（女）
  outline: 0x6b4a30,
};

const PALETTES: Record<MbtiId, Record<PetGender, PetPalette>> = {
  intj: { male: INTJ, female: INTJ },
  esfp: { male: ESFP, female: ESFP },
};

export function getPalette(personality: MbtiId, gender: PetGender): PetPalette {
  return PALETTES[personality][gender];
}
