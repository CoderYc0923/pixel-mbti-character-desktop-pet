import "./styles.css";

import { Application } from "pixi.js";

import { loadConfig, sanitizeConfig, type AppConfig } from "./app/config";
import {
  invokeGetActiveWindowTitle,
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
import { SpeechBubble } from "./ui/SpeechBubble";
import { matchTitle } from "./windowScene/matchTitle";
import { VIEW_H, VIEW_W } from "./pet/viewport";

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
  } catch (err) {
    console.warn("setWindowVisible failed", err);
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
    backgroundColor: 0x000000,
    antialias: false,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    preference: "webgl",
  });
  // Ensure clear to transparent each frame (desktop pet chrome).
  app.renderer.background.alpha = 0;
  root.appendChild(app.canvas);

  const pet = await PetRenderer.create(app);
  await pet.setPersonality(config.personality);
  pet.setGender(config.gender);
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
  dragGrab.attach(pet.getInteractive());

  async function applyRuntime(next: AppConfig): Promise<void> {
    if (next.personality !== pet.getPersonality()) {
      await pet.setPersonality(next.personality);
      pet.setState(fsm.state);
    }
    if (next.gender !== pet.getGender()) {
      pet.setGender(next.gender);
    }
    bubble.setFlags({
      muted: next.muted,
      bubblesEnabled: next.bubblesEnabled,
    });
    await setWindowVisible(next.visible);
  }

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
    pet.tick(now);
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
