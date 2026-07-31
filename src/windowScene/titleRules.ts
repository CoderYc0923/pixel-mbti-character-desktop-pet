import type { SceneId } from "../app/types";

export interface TitleRule {
  pattern: RegExp;
  sceneId: SceneId;
}

export const TITLE_RULES: TitleRule[] = [
  { pattern: /vs code|visual studio code|cursor/i, sceneId: "coding" },
  { pattern: /chrome|edge|firefox/i, sceneId: "browser" },
  { pattern: /zoom|teams|会议/i, sceneId: "meeting" },
  { pattern: /steam|game/i, sceneId: "game" },
  // Word-boundary docs keywords; avoid matching "Docker". Chinese kept without \b.
  { pattern: /\b(docs?|notion|word)\b|飞书文档/i, sceneId: "docs" },
];
