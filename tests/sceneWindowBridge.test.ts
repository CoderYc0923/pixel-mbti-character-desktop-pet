import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { SpeechQueue } from "../src/speech/SpeechQueue";
import { startSpeechScheduler } from "../src/speech/SpeechScheduler";
import type { AppConfig } from "../src/app/config";
import { DEFAULT_CONFIG } from "../src/app/config";
import type { PetState, SceneId } from "../src/app/types";

function makeConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return { ...DEFAULT_CONFIG, ...overrides };
}

describe("active window scene bridge", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function boot(opts: {
    getTitle: () => Promise<string>;
    match?: (title: string) => SceneId;
    pickText?: string;
    config?: AppConfig;
    petState?: PetState;
  }) {
    const config = opts.config ?? makeConfig();
    let petState: PetState = opts.petState ?? "idle";
    const queue = new SpeechQueue();
    const matchTitle = vi.fn(opts.match ?? (() => "coding" as SceneId));
    const pickScene = vi.fn(() => opts.pickText ?? "scene line");

    const stop = startSpeechScheduler({
      getConfig: () => config,
      queue,
      now: () => Date.now(),
      getDayType: () => "workday",
      getTimeSlot: () => "morning",
      pickChatter: () => "",
      getPetState: () => petState,
      random: () => 0.5,
      getActiveWindowTitle: opts.getTitle,
      matchTitle,
      pickScene,
    });

    return {
      queue,
      matchTitle,
      pickScene,
      stop,
      config,
      setPetState: (s: PetState) => {
        petState = s;
      },
    };
  }

  it("enqueues scene after title is stable for 2s", async () => {
    const { queue, matchTitle, pickScene } = boot({
      getTitle: async () => "Visual Studio Code",
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(queue.tick(Date.now())).toBeNull();

    await vi.advanceTimersByTimeAsync(1500);
    expect(queue.tick(Date.now())).toBeNull();

    await vi.advanceTimersByTimeAsync(1500);
    const current = queue.tick(Date.now());
    expect(matchTitle).toHaveBeenCalledWith("Visual Studio Code");
    expect(pickScene).toHaveBeenCalled();
    expect(current?.source).toBe("scene");
    expect(current?.priority).toBe(3);
    expect(current?.text).toBe("scene line");
  });

  it("does not re-fire identical titles", async () => {
    const { queue, pickScene } = boot({
      getTitle: async () => "Chrome - Docs",
      match: () => "browser",
    });

    await vi.advanceTimersByTimeAsync(3000);
    expect(queue.tick(Date.now())?.source).toBe("scene");
    expect(pickScene).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(6000);
    expect(pickScene).toHaveBeenCalledTimes(1);
  });

  it("resets debounce when title changes", async () => {
    let title = "A - VS Code";
    const { queue } = boot({
      getTitle: async () => title,
      match: (t) => (t.includes("Chrome") ? "browser" : "coding"),
      pickText: "ok",
    });

    await vi.advanceTimersByTimeAsync(1500);
    title = "Chrome - search";
    await vi.advanceTimersByTimeAsync(1500);
    // Only 1.5s stable on Chrome — should not fire yet
    expect(queue.tick(Date.now())).toBeNull();

    await vi.advanceTimersByTimeAsync(1500);
    // Still under 2s since Chrome appeared at t=1500 (pendingSince reset at t=3000)
    expect(queue.tick(Date.now())).toBeNull();

    await vi.advanceTimersByTimeAsync(1500);
    expect(queue.tick(Date.now())?.source).toBe("scene");
  });

  it("disables scene polling once on error without throwing", async () => {
    let calls = 0;
    const getTitle = vi.fn(async () => {
      calls += 1;
      throw new Error("denied");
    });

    const { queue, stop } = boot({ getTitle });

    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toBe(1);

    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toBe(1);
    expect(queue.tick(Date.now())).toBeNull();
    stop();
  });

  it("skips unknown scenes", async () => {
    const { queue, pickScene } = boot({
      getTitle: async () => "Something else",
      match: () => "unknown",
    });

    await vi.advanceTimersByTimeAsync(5000);
    expect(pickScene).not.toHaveBeenCalled();
    expect(queue.tick(Date.now())).toBeNull();
  });

  it("does not set lastFiredTitle when muted so scene can fire later", async () => {
    const { queue, pickScene, config } = boot({
      getTitle: async () => "Visual Studio Code",
      config: makeConfig({ muted: true }),
    });

    await vi.advanceTimersByTimeAsync(3000);
    expect(pickScene).not.toHaveBeenCalled();
    expect(queue.tick(Date.now())).toBeNull();

    config.muted = false;
    await vi.advanceTimersByTimeAsync(3000);
    expect(pickScene).toHaveBeenCalled();
    expect(queue.tick(Date.now())?.source).toBe("scene");
  });
});
