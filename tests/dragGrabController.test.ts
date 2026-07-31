import { describe, it, expect } from "vitest";
import { BehaviorFsm, GRAB_MS } from "../src/pet/BehaviorFsm";
import {
  DragGrabController,
  type DragWindowBridge,
} from "../src/pet/DragGrabController";
import { SpeechQueue } from "../src/speech/SpeechQueue";
import type { PetRenderer } from "../src/pet/PetRenderer";
import type { PetState } from "../src/app/types";

function mockPet() {
  let state: PetState = "idle";
  const target = {
    eventMode: "static",
    cursor: "grab",
  };
  return {
    setState: (s: PetState) => {
      state = s;
    },
    getState: () => state,
    getPersonality: () => "intj" as const,
    getInteractive: () => target,
    getSprite: () => target,
  } as unknown as PetRenderer;
}

function mockBridge(): DragWindowBridge {
  let x = 40;
  let y = 60;
  return {
    getLogicalPos: async () => ({ x, y }),
    setLogicalPos: async (nx, ny) => {
      x = nx;
      y = ny;
    },
    getWorkAreaLogical: async () => ({
      x: 0,
      y: 0,
      width: 1000,
      height: 800,
    }),
    getCursorLogical: async () => ({ x: x + 10, y: y + 10 }),
  };
}

describe("DragGrabController", () => {
  it("short hold does not enqueue grab speech", () => {
    const fsm = new BehaviorFsm();
    const pet = mockPet();
    const queue = new SpeechQueue();
    const ctrl = new DragGrabController({
      fsm,
      pet,
      queue,
      getPersonality: () => "intj",
      bridge: mockBridge(),
    });

    ctrl.pointerDown(0);
    ctrl.tick(GRAB_MS - 1);
    ctrl.pointerUp(GRAB_MS - 1);

    expect(fsm.state).toBe("idle");
    expect(queue.tick(GRAB_MS - 1)).toBeNull();
  });

  it("long hold enqueues grab (prio 2) then release (prio 1)", () => {
    const fsm = new BehaviorFsm();
    const pet = mockPet();
    const queue = new SpeechQueue();
    const ctrl = new DragGrabController({
      fsm,
      pet,
      queue,
      getPersonality: () => "intj",
      bridge: mockBridge(),
    });

    ctrl.pointerDown(0);
    ctrl.tick(GRAB_MS);
    expect(fsm.state).toBe("grabbed");
    expect(pet.getState()).toBe("grabbed");
    const grab = queue.tick(GRAB_MS);
    expect(grab?.source).toBe("grab");
    expect(grab?.priority).toBe(2);

    ctrl.pointerUp(GRAB_MS + 10);
    expect(fsm.state).toBe("release");
    expect(pet.getState()).toBe("release");
    const release = queue.tick(GRAB_MS + 10);
    expect(release?.source).toBe("release");
    expect(release?.priority).toBe(1);
  });

  it("calls onReleaseAnimDone after release anim window", () => {
    const fsm = new BehaviorFsm();
    const pet = mockPet();
    const queue = new SpeechQueue();
    const ctrl = new DragGrabController({
      fsm,
      pet,
      queue,
      getPersonality: () => "intj",
      bridge: null,
    });

    ctrl.pointerDown(0);
    ctrl.tick(GRAB_MS);
    ctrl.pointerUp(GRAB_MS + 1);
    expect(fsm.state).toBe("release");

    ctrl.tick(GRAB_MS + 1 + 480);
    expect(fsm.state).toBe("idle");
    expect(pet.getState()).toBe("idle");
  });
});
