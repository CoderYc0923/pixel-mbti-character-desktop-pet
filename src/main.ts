import "./styles.css";
import { Application } from "pixi.js";
import { loadConfig, type AppConfig } from "./app/config";
import { PetRenderer } from "./pet/PetRenderer";
import { SpeechQueue } from "./speech/SpeechQueue";
import { SpeechBubble } from "./ui/SpeechBubble";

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
  let shownText = "";

  app.ticker.add(() => {
    const current = queue.tick(performance.now());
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
