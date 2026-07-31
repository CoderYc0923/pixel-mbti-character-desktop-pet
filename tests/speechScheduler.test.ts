import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { SpeechQueue } from "../src/speech/SpeechQueue";
import { startSpeechScheduler } from "../src/speech/SpeechScheduler";
import type { AppConfig } from "../src/app/config";
import { DEFAULT_CONFIG } from "../src/app/config";
import type { DayType, PetState, TimeSlot } from "../src/app/types";

function makeConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return { ...DEFAULT_CONFIG, ...overrides };
}

describe("SpeechScheduler", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function boot(
    overrides: {
      config?: AppConfig;
      petState?: PetState;
      pickText?: string;
      random?: () => number;
      now?: () => number;
      calendarDate?: () => Date;
      getDayType?: (date: Date) => DayType;
      getTimeSlot?: (date: Date) => TimeSlot;
    } = {},
  ) {
    const config = overrides.config ?? makeConfig();
    let petState = overrides.petState ?? "idle";
    const queue = new SpeechQueue();
    const pickChatter = vi.fn(
      (_p: string, _d: DayType, _t: TimeSlot) => overrides.pickText ?? "hello",
    );
    const getDayType = vi.fn(overrides.getDayType ?? (() => "workday" as DayType));
    const getTimeSlot = vi.fn(overrides.getTimeSlot ?? (() => "morning" as TimeSlot));

    const stop = startSpeechScheduler({
      getConfig: () => config,
      queue,
      now: overrides.now ?? (() => Date.now()),
      calendarDate: overrides.calendarDate,
      getDayType,
      getTimeSlot,
      pickChatter,
      getPetState: () => petState,
      random: overrides.random ?? (() => 0.5),
    });

    return {
      queue,
      pickChatter,
      getDayType,
      getTimeSlot,
      stop,
      setPetState: (s: PetState) => (petState = s),
    };
  }

  it("enqueues chatter after normal interval", () => {
    const { queue } = boot({ random: () => 0.5 });
    vi.advanceTimersByTime(59_999);
    expect(queue.tick(59_999)).toBeNull();
    vi.advanceTimersByTime(1);
    const current = queue.tick(60_000);
    expect(current?.source).toBe("chatter");
    expect(current?.text).toBe("hello");
    expect(current?.priority).toBe(4);
  });

  it("uses dense (30s) and rare (120s) base intervals", () => {
    const dense = boot({ config: makeConfig({ frequency: "dense" }), random: () => 0.5 });
    vi.advanceTimersByTime(30_000);
    expect(dense.queue.tick(30_000)?.source).toBe("chatter");

    const rare = boot({ config: makeConfig({ frequency: "rare" }), random: () => 0.5 });
    vi.advanceTimersByTime(30_000);
    expect(rare.queue.tick(30_000)).toBeNull();
    vi.advanceTimersByTime(90_000);
    expect(rare.queue.tick(120_000)?.source).toBe("chatter");
  });

  it("skips enqueue when muted, bubbles off, or grabbed/release", () => {
    for (const config of [
      makeConfig({ muted: true }),
      makeConfig({ bubblesEnabled: false }),
    ]) {
      const { queue } = boot({ config });
      vi.advanceTimersByTime(60_000);
      expect(queue.tick(60_000)).toBeNull();
    }

    for (const petState of ["grabbed", "release"] as const) {
      const { queue } = boot({ petState });
      vi.advanceTimersByTime(60_000);
      expect(queue.tick(60_000)).toBeNull();
    }
  });

  it("applies jitter to interval", () => {
    const low = boot({ random: () => 0 });
    vi.advanceTimersByTime(47_999);
    expect(low.queue.tick(47_999)).toBeNull();
    vi.advanceTimersByTime(1);
    expect(low.queue.tick(48_000)?.source).toBe("chatter");
    low.stop();

    const high = boot({ random: () => 1 });
    vi.advanceTimersByTime(71_999);
    expect(high.queue.tick(71_999)).toBeNull();
    vi.advanceTimersByTime(1);
    expect(high.queue.tick(72_000)?.source).toBe("chatter");
    high.stop();
  });

  it("stop clears pending timer", () => {
    const { queue, stop } = boot();
    stop();
    vi.advanceTimersByTime(120_000);
    expect(queue.tick(120_000)).toBeNull();
  });

  it("uses wall-clock calendarDate for getDayType, not performance.now-style values", () => {
    const wall = new Date("2026-07-31T10:00:00");
    const { getDayType, getTimeSlot } = boot({
      now: () => 1_234, // monotonic / performance.now-style
      calendarDate: () => wall,
      random: () => 0.5,
    });

    vi.advanceTimersByTime(60_000);

    expect(getDayType).toHaveBeenCalled();
    const dateArg = getDayType.mock.calls[0]![0] as Date;
    expect(dateArg.getTime()).toBe(wall.getTime());
    expect(dateArg.getFullYear()).toBe(2026);
    expect(getTimeSlot).toHaveBeenCalledWith(wall);
  });
});
