import type { AppConfig } from "../app/config";
import type { DayType, MbtiId, PetState, SpeechFrequency, TimeSlot } from "../app/types";
import type { SpeechQueue } from "./SpeechQueue";

const CHATTER_MS = 2800;
const JITTER_FRAC = 0.2;

const BASE_MS: Record<SpeechFrequency, number> = {
  rare: 120_000,
  normal: 60_000,
  dense: 30_000,
};

export type SpeechSchedulerDeps = {
  getConfig: () => AppConfig;
  queue: SpeechQueue;
  now: () => number;
  getDayType: (date: Date) => DayType;
  getTimeSlot: (date: Date) => TimeSlot;
  pickChatter: (personality: MbtiId, dayType: DayType, timeSlot: TimeSlot) => string;
  getPetState: () => PetState;
  random?: () => number;
};

function intervalMs(frequency: SpeechFrequency, random: () => number): number {
  const base = BASE_MS[frequency];
  const jitter = base * JITTER_FRAC * (random() * 2 - 1);
  return Math.max(0, base + jitter);
}

/** Schedule periodic chatter enqueue; returns stop handle. */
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
    const canSpeak =
      !config.muted &&
      config.bubblesEnabled &&
      state !== "grabbed" &&
      state !== "release";

    if (canSpeak) {
      const date = new Date(now);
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

  return () => {
    if (timer != null) clearTimeout(timer);
    timer = null;
  };
}
