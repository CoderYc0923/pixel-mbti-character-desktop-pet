import { describe, it, expect } from "vitest";
import { matchTitle } from "../src/windowScene/matchTitle";

describe("matchTitle", () => {
  it.each([
    ["Visual Studio Code - project", "coding"],
    ["Cursor - file.ts", "coding"],
    ["vs code", "coding"],
    ["Google Chrome", "browser"],
    ["Microsoft Edge", "browser"],
    ["Mozilla Firefox", "browser"],
    ["Zoom Meeting", "meeting"],
    ["Microsoft Teams", "meeting"],
    ["项目会议", "meeting"],
    ["Steam", "game"],
    ["My Game", "game"],
    ["Notion", "docs"],
    ["Microsoft Word", "docs"],
    ["飞书文档", "docs"],
    ["Google Docs", "docs"],
    ["Docker Desktop", "unknown"],
    ["docker", "unknown"],
    ["Calculator", "unknown"],
    ["", "unknown"],
  ] as const)("%s → %s", (title, scene) => {
    expect(matchTitle(title)).toBe(scene);
  });

  it("prefers coding over game when both keywords appear", () => {
    expect(matchTitle("Cursor - game.ts")).toBe("coding");
  });
});
