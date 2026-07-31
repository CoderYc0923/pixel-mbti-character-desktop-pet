import type { Sprite } from "pixi.js";
import {
  sanitizeConfig,
  type AppConfig,
} from "../app/config";
import type { MbtiId, PetGender, SpeechFrequency } from "../app/types";

/** Character / tray-aligned menu actions. */
export type ContextMenuAction =
  | { type: "personality"; value: MbtiId }
  | { type: "gender"; value: PetGender }
  | { type: "toggleMute" }
  | { type: "toggleBubbles" }
  | { type: "toggleRoam" }
  | { type: "frequency"; value: SpeechFrequency }
  | { type: "hide" }
  | { type: "quit" };

export type ContextMenuItem = {
  id: string;
  label: string;
  action: ContextMenuAction;
};

/** Default character context menu (shortcuts + roam/bubbles). */
export const DEFAULT_CONTEXT_ITEMS: ContextMenuItem[] = [
  { id: "intj", label: "INTJ", action: { type: "personality", value: "intj" } },
  { id: "esfp", label: "ESFP", action: { type: "personality", value: "esfp" } },
  { id: "male", label: "男", action: { type: "gender", value: "male" } },
  { id: "female", label: "女", action: { type: "gender", value: "female" } },
  { id: "mute", label: "Mute", action: { type: "toggleMute" } },
  { id: "bubbles", label: "Bubbles", action: { type: "toggleBubbles" } },
  { id: "roam", label: "Roam", action: { type: "toggleRoam" } },
  { id: "hide", label: "Hide", action: { type: "hide" } },
  { id: "quit", label: "Quit", action: { type: "quit" } },
];

/** Pure config reducer for menu actions (quit returns same config). */
export function applyMenuAction(
  config: AppConfig,
  action: ContextMenuAction,
): AppConfig {
  const next: AppConfig = { ...config };
  switch (action.type) {
    case "personality":
      next.personality = action.value;
      break;
    case "gender":
      next.gender = action.value;
      break;
    case "toggleMute":
      next.muted = !next.muted;
      break;
    case "toggleBubbles":
      next.bubblesEnabled = !next.bubblesEnabled;
      break;
    case "toggleRoam":
      next.roamEnabled = !next.roamEnabled;
      break;
    case "frequency":
      next.frequency = action.value;
      break;
    case "hide":
      next.visible = false;
      break;
    case "quit":
      break;
  }
  return sanitizeConfig(next);
}

export type ContextMenuController = {
  open: (clientX: number, clientY: number) => void;
  close: () => void;
  destroy: () => void;
  el: HTMLDivElement;
};

export type AttachContextMenuOptions = {
  getConfig: () => AppConfig;
  onAction: (action: ContextMenuAction) => void | Promise<void>;
  items?: ContextMenuItem[];
  /** Parent for the menu element; defaults to document.body. */
  parent?: HTMLElement;
};

/** Lightweight HTML context menu; returns controller. */
export function createContextMenu(
  opts: AttachContextMenuOptions,
): ContextMenuController {
  const items = opts.items ?? DEFAULT_CONTEXT_ITEMS;
  const parent = opts.parent ?? document.body;

  const el = document.createElement("div");
  el.className = "pet-context-menu";
  el.setAttribute("role", "menu");
  el.hidden = true;

  for (const item of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pet-context-menu__item";
    btn.setAttribute("role", "menuitem");
    btn.dataset.actionId = item.id;
    btn.textContent = item.label;
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      close();
      void opts.onAction(item.action);
    });
    el.appendChild(btn);
  }

  parent.appendChild(el);

  const onDocPointer = (ev: Event) => {
    if (!(ev.target instanceof Node) || !el.contains(ev.target)) {
      close();
    }
  };

  function open(clientX: number, clientY: number): void {
    el.hidden = false;
    el.style.left = `${clientX}px`;
    el.style.top = `${clientY}px`;
    // Defer so the opening click does not immediately close.
    window.setTimeout(() => {
      document.addEventListener("pointerdown", onDocPointer, true);
      document.addEventListener("keydown", onKey, true);
    }, 0);
  }

  function close(): void {
    el.hidden = true;
    document.removeEventListener("pointerdown", onDocPointer, true);
    document.removeEventListener("keydown", onKey, true);
  }

  function onKey(ev: KeyboardEvent): void {
    if (ev.key === "Escape") close();
  }

  function destroy(): void {
    close();
    el.remove();
  }

  return { open, close, destroy, el };
}

/**
 * Right-click sprite → open HTML menu. Ignores left-button drag path.
 * Returns cleanup.
 */
export function bindSpriteContextMenu(
  sprite: Sprite,
  menu: ContextMenuController,
): () => void {
  const onRightDown = (e: {
    button?: number;
    clientX?: number;
    clientY?: number;
    preventDefault?: () => void;
    stopPropagation?: () => void;
  }) => {
    if (e.button != null && e.button !== 2) return;
    e.preventDefault?.();
    e.stopPropagation?.();
    const x = e.clientX ?? 0;
    const y = e.clientY ?? 0;
    menu.open(x, y);
  };

  sprite.eventMode = "static";
  sprite.on("rightdown", onRightDown);

  const onContextMenu = (ev: Event) => {
    ev.preventDefault();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("contextmenu", onContextMenu);
  }

  return () => {
    sprite.off("rightdown", onRightDown);
    if (typeof window !== "undefined") {
      window.removeEventListener("contextmenu", onContextMenu);
    }
    menu.destroy();
  };
}
