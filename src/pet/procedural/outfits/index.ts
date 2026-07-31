import type { SampleOutfitId } from "../../../app/types";
import { GENKAI_OUTFIT } from "./genkai";
import type { OutfitDef } from "./types";
import { YUSUKE_OUTFIT } from "./yusuke";

export type { OutfitDef, OutfitPartSet } from "./types";

const REGISTRY: Record<SampleOutfitId, OutfitDef> = {
  yusuke: YUSUKE_OUTFIT,
  genkai: GENKAI_OUTFIT,
};

export function getOutfit(id: SampleOutfitId): OutfitDef {
  return REGISTRY[id];
}
