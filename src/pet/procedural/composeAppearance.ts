import type { PetGender, SampleOutfitId } from "../../app/types";
import { getBaseParts } from "./baseParts";
import { getOutfit, type OutfitDef } from "./outfits";
import type { BasePartSet } from "./partTypes";

export function resolveAppearance(outfitId: SampleOutfitId): {
  gender: PetGender;
  base: BasePartSet;
  outfit: OutfitDef;
} {
  const outfit = getOutfit(outfitId);
  return { gender: outfit.gender, base: getBaseParts(outfit.gender), outfit };
}
