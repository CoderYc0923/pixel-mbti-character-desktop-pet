import type { AppConfig } from "../app/config";
import type {
  DayType,
  MbtiId,
  PetState,
  SceneId,
  SpeechFrequency,
  TimeSlot,
} from "../app/types";
import type { SpeechQueue } from "./SpeechQueue";

const CHATTER_MS = 2800;
const SCENE_MS = 2800;
const JITTER_FRAC = 0.2;
const SCENE_POLL_MS = 1500;
const TITLE_DEBOUNCE_MS = 2000;

const BASE_MS: Record<SpeechFrequency, number> = {
  rare: 120_000,
  normal: 60_000,
  dense: 30_000,
};

export type SpeechSchedulerDeps = {
  getConfig: () => AppConfig;
  queue: SpeechQueue;
  /** Monotonic clock for queue/debounce/FSM (e.g. performance.now). */
  now: () => number;
  /**
   * Wall-clock date for calendar chatter (day type / time slot).
   * Must NOT be derived from performance.now(). Defaults to () => new Date().
   */
  calendarDate?: () => Date;
  getDayType: (date: Date) => DayType;
  getTimeSlot: (date: Date) => TimeSlot;
  pickChatter: (personality: MbtiId, dayType: DayType, timeSlot: TimeSlot) => string;
  getPetState: () => PetState;
  random?: () => number;
  /** When provided with matchTitle + pickScene, poll active window for scene lines. */
  getActiveWindowTitle?: () => Promise<string>;
  matchTitle?: (title: string) => SceneId;
  pickScene?: (personality: MbtiId, sceneId: SceneId) => string;
};

function intervalMs(frequency: SpeechFrequency, random: () => number): number {
  const base = BASE_MS[frequency];
  const jitter = base * JITTER_FRAC * (random() * 2 - 1);
  return Math.max(0, base + jitter);
}

function canSpeak(config: AppConfig, state: PetState): boolean {
  return (
    !config.muted &&
    config.bubblesEnabled &&
    state !== "grabbed" &&
    state !== "release"
  );
}

/** Schedule periodic chatter + optional scene enqueue; returns stop handle. */
export function startSpeechScheduler(deps: SpeechSchedulerDeps): () => void {
  const random = deps.random ?? Math.random;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const scheduleNext = (): void => {
    const delay = intervalMs(deps.getConfig().frequency, random);
    timer = setTimeout(tick, delay);
  };

  const tick = (): void => {
    const now = deps.now();
    const config = deps.getConfig();
    const state = deps.getPetState();

    if (canSpeak(config, state)) {
      const date = (deps.calendarDate ?? (() => new Date()))();
      const text = deps.pickChatter(
        config.personality,
        deps.getDayType(date),
        deps.getTimeSlot(date),
      );
      if (text) {
        deps.queue.enqueue(
          {
            id: `chatter-${now}`,
            priority: 4,
            text,
            personality: config.personality,
            source: "chatter",
            durationMs: CHATTER_MS,
          },
          now,
        );
      }
    }

    scheduleNext();
  };

  scheduleNext();

  let sceneEnabled = true;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let pendingTitle: string | null = null;
  let pendingSince = 0;
  let lastFiredTitle: string | null = null;
  let pollInFlight = false;

  const stopScene = (): void => {
    if (pollTimer != null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const pollScene = async (): Promise<void> => {
    const getTitle = deps.getActiveWindowTitle;
    const matchTitle = deps.matchTitle;
    const pickScene = deps.pickScene;
    if (!sceneEnabled || !getTitle || !matchTitle || !pickScene) return;
    if (pollInFlight) return;
    pollInFlight = true;
    try {
      const title = await getTitle();
      if (!sceneEnabled) return;

      const now = deps.now();
      if (title !== pendingTitle) {
        pendingTitle = title;
        pendingSince = now;
        return;
      }
      if (now - pendingSince < TITLE_DEBOUNCE_MS) return;
      if (title === lastFiredTitle) return;

      const sceneId = matchTitle(title);
      if (sceneId === "unknown") return;

      const config = deps.getConfig();
      if (!canSpeak(config, deps.getPetState())) return;

      const text = pickScene(config.personality, sceneId);
      if (!text) return;

      deps.queue.enqueue(
        {
          id: `scene-${now}`,
          priority: 3,
          text,
          personality: config.personality,
          source: "scene",
          durationMs: SCENE_MS,
        },
        now,
      );
      lastFiredTitle = title;
    } catch {
      // Permission / platform failure: degrade once, never crash.
      sceneEnabled = false;
      stopScene();
    } finally {
      pollInFlight = false;
    }
  };

  if (deps.getActiveWindowTitle && deps.matchTitle && deps.pickScene) {
    void pollScene();
    pollTimer = setInterval(() => {
      void pollScene();
    }, SCENE_POLL_MS);
  }

  return () => {
    if (timer != null) clearTimeout(timer);
    timer = null;
    sceneEnabled = false;
    stopScene();
  };
}
