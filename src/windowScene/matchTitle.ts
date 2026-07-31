import type { SceneId } from "../app/types";
import { TITLE_RULES } from "./titleRules";

export function matchTitle(title: string): SceneId {
  for (const rule of TITLE_RULES) {
    if (rule.pattern.test(title)) {
      return rule.sceneId;
    }
  }
  return "unknown";
}
