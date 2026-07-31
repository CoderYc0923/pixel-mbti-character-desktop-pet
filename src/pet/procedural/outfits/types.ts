import type { PetGender, SampleOutfitId } from "../../../app/types";
import type { PetPalette } from "../palettes";
import type { PixelPart } from "../partTypes";

export type OutfitPartSet = Partial<
  Record<"hair" | "torso" | "arm" | "leg" | "accessory", PixelPart>
>;

export type OutfitDef = {
  id: SampleOutfitId;
  gender: PetGender;
  palette: PetPalette;
  parts: OutfitPartSet;
};
