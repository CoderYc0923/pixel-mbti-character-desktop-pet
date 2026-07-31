/**
 * Shared mosaic part types and palette index map.
 * 1 skin 2 hair 3 outfit 4 — 5 accent 6 — 7 pants 8 eye/dark 9 shirt A trim B boot
 */
export type PixelPart = {
  w: number;
  rows: readonly string[];
  anchorX?: number;
  anchorY?: number;
};

export type BasePartSet = Partial<
  Record<"head" | "torso" | "arm" | "leg", PixelPart>
>;

export const PART_COLOR_KEYS = [
  null,
  "skin",
  "hair",
  "outfit",
  "outfitDark",
  "accent",
  "outline",
  "pants",
  "hairDark",
  "shirt",
  "trim",
  "boot",
] as const;
