import "./styles.css";
import { Application } from "pixi.js";
import {
  loadConfig,
  sanitizeConfig,
  saveConfig,
  type AppConfig,
} from "./app/config";
import {
  invokeGetActiveWindowTitle,
  invokeQuitApp,
  listenPetConfigUpdated,
} from "./app/ipc";
import { BehaviorFsm } from "./pet/BehaviorFsm";
import { DragGrabController } from "./pet/DragGrabController";
import { PetRenderer } from "./pet/PetRenderer";
import { Roamer } from "./pet/Roamer";
import { getDayType } from "./calendar/dayType";
import { getTimeSlot } from "./calendar/timeSlot";
import { pickChatter, pickScene } from "./speech/lines";
import { SpeechQueue } from "./speech/SpeechQueue";
import { startSpeechScheduler } from "./speech/SpeechScheduler";
import {
  applyMenuAction,
  bindSpriteContextMenu,
  createContextMenu,
  type ContextMenuAction,
} from "./ui/contextMenu";
import { SpeechBubble } from "./ui/SpeechBubble";
import { matchTitle } from "./windowScene/matchTitle";

const VIEW_W = 160;
const VIEW_H = 200;

async function setWindowVisible(visible: boolean): Promise<void> {
  try {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    const win = getCurrentWindow();
    if (visible) {
      await win.show();
      await win.setFocus();
    } else {
      await win.hide();
    }
  } catch {
    /* browser / non-Tauri */
  }
}

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) throw new Error("#app missing");

  const config: AppConfig = await loadConfig();

  const app = new Application();
  await app.init({
    width: VIEW_W,
    height: VIEW_H,
    backgroundAlpha: 0,
    antialias: false,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });
  root.appendChild(app.canvas);

  const pet = await PetRenderer.create(app);
  await pet.setPersonality(config.personality);
  pet.setState("idle");

  const bubble = new SpeechBubble(root);
  bubble.setFlags({
    muted: config.muted,
    bubblesEnabled: config.bubblesEnabled,
  });

  const queue = new SpeechQueue();
  const fsm = new BehaviorFsm();
  const roamer = new Roamer({
    fsm,
    pet,
    getRoamEnabled: () => config.roamEnabled,
  });
  const dragGrab = new DragGrabController({
    fsm,
    pet,
    queue,
    getPersonality: () => pet.getPersonality(),
    roamer,
  });
  dragGrab.attach(pet.getSprite());

  async function applyRuntime(next: AppConfig): Promise<void> {
    if (next.personality !== pet.getPersonality()) {
      await pet.setPersonality(next.personality);
      pet.setState(fsm.state);
    }
    bubble.setFlags({
      muted: next.muted,
      bubblesEnabled: next.bubblesEnabled,
    });
    await setWindowVisible(next.visible);
  }

  async function commitConfig(next: AppConfig): Promise<void> {
    const ok = await saveConfig(next);
    if (!ok) {
      console.error("commitConfig: saveConfig failed");
      return;
    }
    Object.assign(config, next);
    await applyRuntime(config);
  }

  async function onMenuAction(action: ContextMenuAction): Promise<void> {
    if (action.type === "quit") {
      try {
        await invokeQuitApp();
      } catch {
        /* non-Tauri */
      }
      return;
    }
    const next = applyMenuAction(config, action);
    await commitConfig(next);
  }

  const contextMenu = createContextMenu({
    getConfig: () => config,
    onAction: onMenuAction,
    parent: root,
  });
  bindSpriteContextMenu(pet.getSprite(), contextMenu);

  void listenPetConfigUpdated((payload) => {
    const next = sanitizeConfig(payload);
    Object.assign(config, next);
    void applyRuntime(config);
  });

  startSpeechScheduler({
    getConfig: () => config,
    queue,
    now: () => performance.now(),
    calendarDate: () => new Date(),
    getDayType,
    getTimeSlot,
    pickChatter,
    getPetState: () => fsm.state,
    getActiveWindowTitle: invokeGetActiveWindowTitle,
    matchTitle,
    pickScene,
  });

  let shownText = "";

  app.ticker.add(() => {
    const now = performance.now();
    roamer.tick(now);
    dragGrab.tick(now);

    const current = queue.tick(now);
    const canShow =
      !!current && !config.muted && config.bubblesEnabled && !!current.text;

    if (!canShow) {
      if (shownText) {
        bubble.hide();
        shownText = "";
      }
      return;
    }

    if (current.text !== shownText) {
      bubble.show(current.text);
      shownText = current.text;
    }
  });

  if (!config.visible) {
    await setWindowVisible(false);
  }
}

boot().catch((err) => {
  console.error("mbti-pet boot failed", err);
});
