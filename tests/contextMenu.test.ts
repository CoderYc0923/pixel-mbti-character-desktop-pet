/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { DEFAULT_CONFIG, type AppConfig } from "../src/app/config";
import {
  applyMenuAction,
  createContextMenu,
  DEFAULT_CONTEXT_ITEMS,
  type ContextMenuAction,
} from "../src/ui/contextMenu";

function cfg(overrides: Partial<AppConfig> = {}): AppConfig {
  return { ...DEFAULT_CONFIG, ...overrides };
}

describe("applyMenuAction", () => {
  it("switches personality and gender", () => {
    expect(
      applyMenuAction(cfg(), { type: "personality", value: "esfp" }).personality,
    ).toBe("esfp");
    expect(
      applyMenuAction(cfg(), { type: "gender", value: "female" }).gender,
    ).toBe("female");
  });

  it("toggles mute, bubbles, roam", () => {
    expect(applyMenuAction(cfg(), { type: "toggleMute" }).muted).toBe(true);
    expect(
      applyMenuAction(cfg({ bubblesEnabled: true }), { type: "toggleBubbles" })
        .bubblesEnabled,
    ).toBe(false);
    expect(
      applyMenuAction(cfg({ roamEnabled: true }), { type: "toggleRoam" })
        .roamEnabled,
    ).toBe(false);
  });

  it("sets frequency and hide", () => {
    expect(
      applyMenuAction(cfg(), { type: "frequency", value: "dense" }).frequency,
    ).toBe("dense");
    expect(applyMenuAction(cfg(), { type: "hide" }).visible).toBe(false);
  });

  it("quit leaves config unchanged", () => {
    const before = cfg({ muted: true });
    expect(applyMenuAction(before, { type: "quit" })).toEqual(before);
  });
});

describe("createContextMenu", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders default items and fires onAction", async () => {
    const actions: ContextMenuAction[] = [];
    const menu = createContextMenu({
      getConfig: () => cfg(),
      onAction: (a) => {
        actions.push(a);
      },
    });

    expect(menu.el.hidden).toBe(true);
    menu.open(10, 20);
    expect(menu.el.hidden).toBe(false);
    expect(menu.el.style.left).toBe("10px");
    expect(menu.el.querySelectorAll('[role="menuitem"]').length).toBe(
      DEFAULT_CONTEXT_ITEMS.length,
    );

    const muteBtn = menu.el.querySelector(
      '[data-action-id="mute"]',
    ) as HTMLButtonElement;
    muteBtn.click();
    expect(actions).toEqual([{ type: "toggleMute" }]);
    expect(menu.el.hidden).toBe(true);

    menu.destroy();
    expect(document.body.contains(menu.el)).toBe(false);
  });

  it("closes on Escape", () => {
    const menu = createContextMenu({
      getConfig: () => cfg(),
      onAction: vi.fn(),
    });
    menu.open(0, 0);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    // key listener attached after open timeout
    return new Promise<void>((resolve) => {
      window.setTimeout(() => {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        expect(menu.el.hidden).toBe(true);
        menu.destroy();
        resolve();
      }, 5);
    });
  });
});
