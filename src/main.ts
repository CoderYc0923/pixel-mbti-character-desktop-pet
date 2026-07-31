import "./styles.css";
import { Application } from "pixi.js";
import { loadConfig, type AppConfig } from "./app/config";
import { BehaviorFsm } from "./pet/BehaviorFsm";
import { DragGrabController } from "./pet/DragGrabController";
import { PetRenderer } from "./pet/PetRenderer";
import { Roamer } from "./pet/Roamer";
import { invokeGetActiveWindowTitle } from "./app/ipc";
import { getDayType } from "./calendar/dayType";
import { getTimeSlot } from "./calendar/timeSlot";
import { pickChatter, pickScene } from "./speech/lines";
import { SpeechQueue } from "./speech/SpeechQueue";
import { startSpeechScheduler } from "./speech/SpeechScheduler";
import { SpeechBubble } from "./ui/SpeechBubble";
import { matchTitle } from "./windowScene/matchTitle";

const VIEW_W = 160;
const VIEW_H = 200;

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

  startSpeechScheduler({
    getConfig: () => config,
    queue,
    now: () => performance.now(),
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
}

boot().catch((err) => {
  console.error("mbti-pet boot failed", err);
});
